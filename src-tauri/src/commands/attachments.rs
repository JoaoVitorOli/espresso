use crate::attachments::{percent_decode, validate_attachment_size};
use crate::db::pages;
use crate::db::AppState;
use crate::r2::{
    cleanup_unused_objects, load_r2_config_from_env, object_key, public_url, upload_object,
    CleanupReport,
};
use crate::unsplash::{load_unsplash_config_from_env, search_photos, UnsplashImage};
use tauri::ipc::{InvokeBody, Request};
use tauri::State;

#[tauri::command]
pub async fn save_attachment(request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(data) = request.body() else {
        return Err("corpo da requisição deve ser binário".to_string());
    };

    validate_attachment_size(data.len())?;

    let file_name = request
        .headers()
        .get("x-file-name")
        .and_then(|value| value.to_str().ok())
        .map(percent_decode)
        .unwrap_or_else(|| "arquivo".to_string());

    let content_type = request
        .headers()
        .get("x-content-type")
        .and_then(|value| value.to_str().ok())
        .unwrap_or("application/octet-stream")
        .to_string();

    let data = data.clone();

    let config = load_r2_config_from_env()?;
    let key = object_key(&file_name);
    upload_object(&config, &key, &content_type, data).await?;

    Ok(public_url(&config, &key))
}

#[tauri::command]
pub async fn cleanup_unused_attachments(state: State<'_, AppState>) -> Result<CleanupReport, String> {
    let referenced_texts: Vec<String> = {
        let conn = state.db.lock().map_err(|e| e.to_string())?;
        pages::list_pages(&conn)
            .map_err(|e| e.to_string())?
            .into_iter()
            .flat_map(|page| {
                [
                    Some(page.content),
                    page.banner_url,
                    page.icon_image_url,
                ]
            })
            .flatten()
            .collect()
    };

    let config = load_r2_config_from_env()?;
    let refs: Vec<&str> = referenced_texts.iter().map(String::as_str).collect();
    cleanup_unused_objects(&config, &refs).await
}

#[tauri::command]
pub async fn search_unsplash_images(query: String) -> Result<Vec<UnsplashImage>, String> {
    let config = load_unsplash_config_from_env()?;
    search_photos(&config, &query).await
}
