use crate::attachments::{percent_decode, validate_attachment_size, write_attachment};
use tauri::ipc::{InvokeBody, Request};
use tauri::Manager;

#[tauri::command]
pub fn save_attachment(app: tauri::AppHandle, request: Request) -> Result<String, String> {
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

    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("attachments");

    let path = write_attachment(&dir, &file_name, data).map_err(|e| e.to_string())?;

    Ok(path.to_string_lossy().into_owned())
}
