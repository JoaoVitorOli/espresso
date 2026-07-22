use crate::attachments::{percent_decode, validate_attachment_size};
use crate::r2::{load_r2_config_from_env, object_key, public_url, upload_object};
use tauri::ipc::{InvokeBody, Request};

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
