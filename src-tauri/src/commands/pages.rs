use crate::db::pages::{self, Page};
use crate::db::AppState;
use tauri::State;

#[tauri::command]
pub fn create_page(state: State<AppState>, workspace_id: String, title: String) -> Result<Page, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::create_page(&conn, &workspace_id, &title).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_page(state: State<AppState>, id: String) -> Result<Option<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::get_page(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_pages(state: State<AppState>) -> Result<Vec<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::list_pages(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_page(
    state: State<AppState>,
    id: String,
    title: Option<String>,
    content: Option<String>,
) -> Result<Option<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::update_page(&conn, &id, title.as_deref(), content.as_deref()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_page(state: State<AppState>, id: String) -> Result<bool, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::delete_page(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn move_page(
    state: State<AppState>,
    id: String,
    workspace_id: String,
    index: i64,
) -> Result<Option<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::move_page(&conn, &id, &workspace_id, index).map_err(|e| e.to_string())
}
