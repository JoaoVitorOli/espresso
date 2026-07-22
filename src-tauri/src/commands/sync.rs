use tauri::State;

use crate::db::AppState;
use crate::sync::client::load_supabase_config_from_env;
use crate::sync::engine::{self, SyncSummary};
use crate::sync::session::{SupabaseSession, SyncState};

#[tauri::command]
pub fn set_supabase_session(
    sync_state: State<SyncState>,
    access_token: Option<String>,
    user_id: Option<String>,
) -> Result<(), String> {
    let mut guard = sync_state.0.lock().map_err(|e| e.to_string())?;
    *guard = match (access_token, user_id) {
        (Some(access_token), Some(user_id)) => Some(SupabaseSession { access_token, user_id }),
        _ => None,
    };
    Ok(())
}

#[tauri::command]
pub async fn run_sync(
    db: State<'_, AppState>,
    sync_state: State<'_, SyncState>,
) -> Result<SyncSummary, String> {
    let session = {
        let guard = sync_state.0.lock().map_err(|e| e.to_string())?;
        guard.clone()
    };
    let Some(session) = session else {
        return Err("Faça login para sincronizar".to_string());
    };

    let config = load_supabase_config_from_env()?;
    let http = reqwest::Client::new();

    engine::sync_all(&db.db, &http, &config, &session).await
}
