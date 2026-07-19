use crate::db::workspaces::{self, Workspace};
use crate::db::AppState;
use tauri::State;

#[tauri::command]
pub fn create_workspace(state: State<AppState>, title: String) -> Result<Workspace, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::create_workspace(&conn, &title).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_workspace(state: State<AppState>, id: String) -> Result<Option<Workspace>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::get_workspace(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_workspaces(state: State<AppState>) -> Result<Vec<Workspace>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::list_workspaces(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_workspace(
    state: State<AppState>,
    id: String,
    title: Option<String>,
) -> Result<Option<Workspace>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::update_workspace(&conn, &id, title.as_deref()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_workspace(state: State<AppState>, id: String) -> Result<bool, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::delete_workspace(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn move_workspace(
    state: State<AppState>,
    id: String,
    index: i64,
) -> Result<Option<Workspace>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    workspaces::move_workspace(&conn, &id, index).map_err(|e| e.to_string())
}
