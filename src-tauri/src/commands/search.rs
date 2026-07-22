use crate::db::search::{self, PageSearchResult};
use crate::db::AppState;
use tauri::State;

#[tauri::command]
pub fn search_pages(state: State<AppState>, query: String) -> Result<Vec<PageSearchResult>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    search::search_pages(&conn, &query).map_err(|e| e.to_string())
}
