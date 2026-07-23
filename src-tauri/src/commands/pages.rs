use crate::db::blocks::{self, Backlink, BlockInput, LinkInput};
use crate::db::pages::{self, Page, SortBy};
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
pub fn sync_page_blocks(
    state: State<AppState>,
    page_id: String,
    blocks: Vec<BlockInput>,
    links: Vec<LinkInput>,
) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    blocks::sync_page_blocks(&conn, &page_id, &blocks, &links).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_backlinks(state: State<AppState>, page_id: String) -> Result<Vec<Backlink>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    blocks::list_backlinks(&conn, &page_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_page_icon(
    state: State<AppState>,
    id: String,
    icon_emoji: Option<String>,
    icon_image_url: Option<String>,
) -> Result<Option<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::set_page_icon(&conn, &id, icon_emoji.as_deref(), icon_image_url.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_page_banner(
    state: State<AppState>,
    id: String,
    banner_url: Option<String>,
    banner_position_y: Option<f64>,
) -> Result<Option<Page>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::set_page_banner(&conn, &id, banner_url.as_deref(), banner_position_y)
        .map_err(|e| e.to_string())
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

#[tauri::command]
pub fn sort_pages(state: State<AppState>, workspace_id: String, sort_by: SortBy) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    pages::sort_pages(&conn, &workspace_id, sort_by).map_err(|e| e.to_string())
}
