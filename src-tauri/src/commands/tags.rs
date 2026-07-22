use crate::db::tags::{self, PageTag, Tag};
use crate::db::AppState;
use tauri::State;

#[tauri::command]
pub fn create_tag(state: State<AppState>, name: String) -> Result<Tag, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::create_tag(&conn, &name).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_tags(state: State<AppState>) -> Result<Vec<Tag>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::list_tags(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_tag(state: State<AppState>, id: String) -> Result<bool, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::delete_tag(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_page_tag(state: State<AppState>, page_id: String, tag_id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::add_page_tag(&conn, &page_id, &tag_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn remove_page_tag(state: State<AppState>, page_id: String, tag_id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::remove_page_tag(&conn, &page_id, &tag_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_page_tags(state: State<AppState>) -> Result<Vec<PageTag>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    tags::list_page_tags(&conn).map_err(|e| e.to_string())
}
