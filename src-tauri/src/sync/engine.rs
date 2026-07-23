use std::sync::Mutex;

use chrono::{DateTime, Utc};
use reqwest::Client;
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::db::pages::{self, Page};
use crate::db::workspaces::{self, Workspace};
use crate::sync::client::{delete_url, select_own_rows_url, upsert_url, SupabaseConfig};
use crate::sync::conflict::{resolve_conflict, LocalPageSync, RemotePageSync, SyncDecision};
use crate::sync::record::{self, SyncTable};
use crate::sync::session::SupabaseSession;

#[derive(Debug, Clone, Default, Serialize)]
pub struct SyncSummary {
    pub pushed: u32,
    pub pulled: u32,
    pub conflicts: u32,
    pub deleted: u32,
}

impl SyncSummary {
    fn merge(&mut self, other: SyncSummary) {
        self.pushed += other.pushed;
        self.pulled += other.pulled;
        self.conflicts += other.conflicts;
        self.deleted += other.deleted;
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct RemoteWorkspaceRow {
    id: String,
    user_id: String,
    title: String,
    position: f64,
    created_at: String,
    updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct RemotePageRow {
    id: String,
    user_id: String,
    workspace_id: String,
    title: String,
    content: String,
    position: f64,
    icon_emoji: Option<String>,
    icon_image_url: Option<String>,
    banner_url: Option<String>,
    banner_position_y: Option<f64>,
    created_at: String,
    updated_at: String,
}

pub fn conflict_copy_title(original_title: &str, at: DateTime<Utc>) -> String {
    format!("{original_title} (conflito {})", at.format("%d/%m/%Y %H:%M"))
}

fn parse_timestamp(value: &str) -> Result<DateTime<Utc>, String> {
    DateTime::parse_from_rfc3339(value)
        .map(|dt| dt.with_timezone(&Utc))
        .map_err(|e| format!("timestamp inválido \"{value}\": {e}"))
}

fn now() -> String {
    Utc::now().to_rfc3339()
}

fn decide<'a, T>(
    local_updated_at: &str,
    dirty: bool,
    last_synced_at: Option<&str>,
    remote: Option<&'a T>,
    remote_updated_at: impl Fn(&'a T) -> &'a str,
) -> Result<SyncDecision, String> {
    let local_sync = LocalPageSync {
        updated_at: parse_timestamp(local_updated_at)?,
        dirty,
        last_synced_at: last_synced_at.map(parse_timestamp).transpose()?,
    };
    let remote_sync = remote
        .map(|row| parse_timestamp(remote_updated_at(row)))
        .transpose()?
        .map(|updated_at| RemotePageSync { updated_at });

    Ok(resolve_conflict(&local_sync, remote_sync.as_ref()))
}

async fn fetch_remote_rows<T: for<'de> Deserialize<'de>>(
    http: &Client,
    config: &SupabaseConfig,
    session: &SupabaseSession,
    table: &str,
) -> Result<Vec<T>, String> {
    let url = select_own_rows_url(config, table, &session.user_id);
    let response = http
        .get(url)
        .header("apikey", &config.anon_key)
        .header("Authorization", format!("Bearer {}", session.access_token))
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !response.status().is_success() {
        return Err(format!("falha ao buscar {table} remotos: {}", response.status()));
    }

    response.json::<Vec<T>>().await.map_err(|e| e.to_string())
}

async fn push_remote_rows<T: Serialize>(
    http: &Client,
    config: &SupabaseConfig,
    session: &SupabaseSession,
    table: &str,
    rows: &[T],
) -> Result<(), String> {
    if rows.is_empty() {
        return Ok(());
    }

    let response = http
        .post(upsert_url(config, table))
        .header("apikey", &config.anon_key)
        .header("Authorization", format!("Bearer {}", session.access_token))
        .header("Content-Type", "application/json")
        .header("Prefer", "resolution=merge-duplicates,return=minimal")
        .json(rows)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !response.status().is_success() {
        return Err(format!("falha ao enviar {table} para o Supabase: {}", response.status()));
    }

    Ok(())
}

async fn push_deletes(
    http: &Client,
    config: &SupabaseConfig,
    session: &SupabaseSession,
    table: &str,
    ids: &[String],
) -> Result<(), String> {
    if ids.is_empty() {
        return Ok(());
    }

    let response = http
        .delete(delete_url(config, table, ids))
        .header("apikey", &config.anon_key)
        .header("Authorization", format!("Bearer {}", session.access_token))
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !response.status().is_success() {
        return Err(format!("falha ao apagar {table} no Supabase: {}", response.status()));
    }

    Ok(())
}

fn upsert_workspace_from_remote(conn: &Connection, remote: &RemoteWorkspaceRow) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO workspaces (id, title, position, created_at, updated_at, dirty, last_synced_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, ?5)
         ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            position = excluded.position,
            updated_at = excluded.updated_at,
            dirty = 0,
            last_synced_at = excluded.last_synced_at",
        params![remote.id, remote.title, remote.position, remote.created_at, remote.updated_at],
    )?;
    Ok(())
}

fn upsert_page_from_remote(conn: &Connection, remote: &RemotePageRow) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO pages (
            id, workspace_id, title, content, position,
            icon_emoji, icon_image_url, banner_url, banner_position_y,
            created_at, updated_at, dirty, last_synced_at
         )
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 0, ?11)
         ON CONFLICT(id) DO UPDATE SET
            workspace_id = excluded.workspace_id,
            title = excluded.title,
            content = excluded.content,
            position = excluded.position,
            icon_emoji = excluded.icon_emoji,
            icon_image_url = excluded.icon_image_url,
            banner_url = excluded.banner_url,
            banner_position_y = excluded.banner_position_y,
            updated_at = excluded.updated_at,
            dirty = 0,
            last_synced_at = excluded.last_synced_at",
        params![
            remote.id,
            remote.workspace_id,
            remote.title,
            remote.content,
            remote.position,
            remote.icon_emoji,
            remote.icon_image_url,
            remote.banner_url,
            remote.banner_position_y,
            remote.created_at,
            remote.updated_at,
        ],
    )?;
    Ok(())
}

fn create_page_conflict_copy(conn: &Connection, local: &Page, at: DateTime<Utc>) -> rusqlite::Result<()> {
    let title = conflict_copy_title(&local.title, at);
    let copy = pages::create_page(conn, &local.workspace_id, &title)?;
    pages::update_page(conn, &copy.id, None, Some(&local.content))?;
    if local.icon_emoji.is_some() || local.icon_image_url.is_some() {
        pages::set_page_icon(conn, &copy.id, local.icon_emoji.as_deref(), local.icon_image_url.as_deref())?;
    }
    if local.banner_url.is_some() {
        pages::set_page_banner(conn, &copy.id, local.banner_url.as_deref(), local.banner_position_y)?;
    }
    Ok(())
}

fn create_workspace_conflict_copy(conn: &Connection, local: &Workspace, at: DateTime<Utc>) -> rusqlite::Result<()> {
    let title = conflict_copy_title(&local.title, at);
    workspaces::create_workspace(conn, &title)?;
    Ok(())
}

fn plan_workspaces(
    conn: &Connection,
    session: &SupabaseSession,
    remote_rows: &[RemoteWorkspaceRow],
    deleted_ids: &[String],
) -> Result<(Vec<RemoteWorkspaceRow>, SyncSummary), String> {
    let mut summary = SyncSummary::default();
    let mut to_push = Vec::new();

    let local_workspaces = workspaces::list_workspaces(conn).map_err(|e| e.to_string())?;
    let local_sync_state = record::list_all(conn, SyncTable::Workspaces).map_err(|e| e.to_string())?;

    for local in &local_workspaces {
        let state = local_sync_state
            .iter()
            .find(|record| record.id == local.id)
            .ok_or_else(|| format!("workspace {} sem estado de sync", local.id))?;
        let remote = remote_rows.iter().find(|row| row.id == local.id);

        let decision = decide(
            &local.updated_at,
            state.dirty,
            state.last_synced_at.as_deref(),
            remote,
            |row: &RemoteWorkspaceRow| row.updated_at.as_str(),
        )?;

        match decision {
            SyncDecision::NoOp => {}
            SyncDecision::Delete => {
                workspaces::delete_workspace(conn, &local.id).map_err(|e| e.to_string())?;
                summary.deleted += 1;
            }
            SyncDecision::Push => {
                to_push.push(RemoteWorkspaceRow {
                    id: local.id.clone(),
                    user_id: session.user_id.clone(),
                    title: local.title.clone(),
                    position: local.position,
                    created_at: local.created_at.clone(),
                    updated_at: local.updated_at.clone(),
                });
            }
            SyncDecision::Pull => {
                upsert_workspace_from_remote(conn, remote.expect("pull implies remote")).map_err(|e| e.to_string())?;
                summary.pulled += 1;
            }
            SyncDecision::Conflict => {
                create_workspace_conflict_copy(conn, local, Utc::now()).map_err(|e| e.to_string())?;
                upsert_workspace_from_remote(conn, remote.expect("conflict implies remote")).map_err(|e| e.to_string())?;
                summary.conflicts += 1;
            }
        }
    }

    for remote in remote_rows {
        let is_locally_deleted = deleted_ids.iter().any(|id| id == &remote.id);
        if !is_locally_deleted && !local_workspaces.iter().any(|w| w.id == remote.id) {
            upsert_workspace_from_remote(conn, remote).map_err(|e| e.to_string())?;
            summary.pulled += 1;
        }
    }

    Ok((to_push, summary))
}

fn plan_pages(
    conn: &Connection,
    session: &SupabaseSession,
    remote_rows: &[RemotePageRow],
    deleted_ids: &[String],
) -> Result<(Vec<RemotePageRow>, SyncSummary), String> {
    let mut summary = SyncSummary::default();
    let mut to_push = Vec::new();

    let local_pages = pages::list_pages(conn).map_err(|e| e.to_string())?;
    let local_sync_state = record::list_all(conn, SyncTable::Pages).map_err(|e| e.to_string())?;

    for local in &local_pages {
        let state = local_sync_state
            .iter()
            .find(|record| record.id == local.id)
            .ok_or_else(|| format!("página {} sem estado de sync", local.id))?;
        let remote = remote_rows.iter().find(|row| row.id == local.id);

        let decision = decide(
            &local.updated_at,
            state.dirty,
            state.last_synced_at.as_deref(),
            remote,
            |row: &RemotePageRow| row.updated_at.as_str(),
        )?;

        match decision {
            SyncDecision::NoOp => {}
            SyncDecision::Delete => {
                pages::delete_page(conn, &local.id).map_err(|e| e.to_string())?;
                summary.deleted += 1;
            }
            SyncDecision::Push => {
                to_push.push(RemotePageRow {
                    id: local.id.clone(),
                    user_id: session.user_id.clone(),
                    workspace_id: local.workspace_id.clone(),
                    title: local.title.clone(),
                    content: local.content.clone(),
                    position: local.position,
                    icon_emoji: local.icon_emoji.clone(),
                    icon_image_url: local.icon_image_url.clone(),
                    banner_url: local.banner_url.clone(),
                    banner_position_y: local.banner_position_y,
                    created_at: local.created_at.clone(),
                    updated_at: local.updated_at.clone(),
                });
            }
            SyncDecision::Pull => {
                upsert_page_from_remote(conn, remote.expect("pull implies remote")).map_err(|e| e.to_string())?;
                summary.pulled += 1;
            }
            SyncDecision::Conflict => {
                create_page_conflict_copy(conn, local, Utc::now()).map_err(|e| e.to_string())?;
                upsert_page_from_remote(conn, remote.expect("conflict implies remote")).map_err(|e| e.to_string())?;
                summary.conflicts += 1;
            }
        }
    }

    for remote in remote_rows {
        let is_locally_deleted = deleted_ids.iter().any(|id| id == &remote.id);
        if !is_locally_deleted && !local_pages.iter().any(|p| p.id == remote.id) {
            upsert_page_from_remote(conn, remote).map_err(|e| e.to_string())?;
            summary.pulled += 1;
        }
    }

    Ok((to_push, summary))
}

pub async fn sync_all(
    db: &Mutex<Connection>,
    http: &Client,
    config: &SupabaseConfig,
    session: &SupabaseSession,
) -> Result<SyncSummary, String> {
    let mut summary = SyncSummary::default();

    let remote_workspaces =
        fetch_remote_rows::<RemoteWorkspaceRow>(http, config, session, "workspaces").await?;
    let deleted_workspace_ids = {
        let conn = db.lock().map_err(|e| e.to_string())?;
        record::list_deleted(&conn, SyncTable::Workspaces).map_err(|e| e.to_string())?
    };
    let (to_push_workspaces, workspaces_summary) = {
        let conn = db.lock().map_err(|e| e.to_string())?;
        plan_workspaces(&conn, session, &remote_workspaces, &deleted_workspace_ids)?
    };
    summary.merge(workspaces_summary);

    push_remote_rows(http, config, session, "workspaces", &to_push_workspaces).await?;
    if !to_push_workspaces.is_empty() {
        let conn = db.lock().map_err(|e| e.to_string())?;
        let now_ts = now();
        for row in &to_push_workspaces {
            record::mark_synced(&conn, SyncTable::Workspaces, &row.id, &now_ts).map_err(|e| e.to_string())?;
        }
    }
    summary.pushed += to_push_workspaces.len() as u32;

    push_deletes(http, config, session, "workspaces", &deleted_workspace_ids).await?;
    if !deleted_workspace_ids.is_empty() {
        let conn = db.lock().map_err(|e| e.to_string())?;
        for id in &deleted_workspace_ids {
            record::clear_deleted(&conn, SyncTable::Workspaces, id).map_err(|e| e.to_string())?;
        }
        summary.deleted += deleted_workspace_ids.len() as u32;
    }

    let remote_pages = fetch_remote_rows::<RemotePageRow>(http, config, session, "pages").await?;
    let deleted_page_ids = {
        let conn = db.lock().map_err(|e| e.to_string())?;
        record::list_deleted(&conn, SyncTable::Pages).map_err(|e| e.to_string())?
    };
    let (to_push_pages, pages_summary) = {
        let conn = db.lock().map_err(|e| e.to_string())?;
        plan_pages(&conn, session, &remote_pages, &deleted_page_ids)?
    };
    summary.merge(pages_summary);

    push_remote_rows(http, config, session, "pages", &to_push_pages).await?;
    if !to_push_pages.is_empty() {
        let conn = db.lock().map_err(|e| e.to_string())?;
        let now_ts = now();
        for row in &to_push_pages {
            record::mark_synced(&conn, SyncTable::Pages, &row.id, &now_ts).map_err(|e| e.to_string())?;
        }
    }
    summary.pushed += to_push_pages.len() as u32;

    push_deletes(http, config, session, "pages", &deleted_page_ids).await?;
    if !deleted_page_ids.is_empty() {
        let conn = db.lock().map_err(|e| e.to_string())?;
        for id in &deleted_page_ids {
            record::clear_deleted(&conn, SyncTable::Pages, id).map_err(|e| e.to_string())?;
        }
        summary.deleted += deleted_page_ids.len() as u32;
    }

    Ok(summary)
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::TimeZone;

    use crate::db::open_test_connection;

    fn session() -> SupabaseSession {
        SupabaseSession {
            access_token: "token".to_string(),
            user_id: "user-1".to_string(),
        }
    }

    #[test]
    fn conflict_copy_title_formats_original_title_with_date() {
        let at = Utc.with_ymd_and_hms(2026, 3, 5, 14, 30, 0).unwrap();

        let title = conflict_copy_title("Minhas notas", at);

        assert_eq!(title, "Minhas notas (conflito 05/03/2026 14:30)");
    }

    #[test]
    fn plan_pages_queues_push_for_dirty_local_page_absent_remotely() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        let page = pages::create_page(&conn, &workspace.id, "Nova página").unwrap();

        let (to_push, summary) = plan_pages(&conn, &session(), &[], &[]).unwrap();

        assert_eq!(to_push.len(), 1);
        assert_eq!(to_push[0].id, page.id);
        assert_eq!(summary.pulled, 0);
        assert_eq!(summary.conflicts, 0);
    }

    #[test]
    fn plan_pages_pulls_when_remote_is_newer_and_local_is_clean() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        let page = pages::create_page(&conn, &workspace.id, "Original").unwrap();
        record::mark_synced(&conn, SyncTable::Pages, &page.id, &page.updated_at).unwrap();

        let remote = RemotePageRow {
            id: page.id.clone(),
            user_id: "user-1".to_string(),
            workspace_id: workspace.id.clone(),
            title: "Editado em outro device".to_string(),
            content: r#"{"remote":true}"#.to_string(),
            position: page.position,
            icon_emoji: None,
            icon_image_url: None,
            banner_url: None,
            banner_position_y: None,
            created_at: page.created_at.clone(),
            updated_at: "2999-01-01T00:00:00Z".to_string(),
        };

        let (to_push, summary) = plan_pages(&conn, &session(), &[remote], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.pulled, 1);

        let updated = pages::get_page(&conn, &page.id).unwrap().unwrap();
        assert_eq!(updated.title, "Editado em outro device");
        assert_eq!(updated.content, r#"{"remote":true}"#);
    }

    #[test]
    fn plan_pages_inserts_remote_only_page_locally() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        record::mark_synced(&conn, SyncTable::Workspaces, &workspace.id, &workspace.updated_at).unwrap();

        let remote = RemotePageRow {
            id: "remote-page-1".to_string(),
            user_id: "user-1".to_string(),
            workspace_id: workspace.id.clone(),
            title: "Criada em outro device".to_string(),
            content: "{}".to_string(),
            position: 0.0,
            icon_emoji: None,
            icon_image_url: None,
            banner_url: None,
            banner_position_y: None,
            created_at: "2026-01-01T00:00:00Z".to_string(),
            updated_at: "2026-01-01T00:00:00Z".to_string(),
        };

        let (to_push, summary) = plan_pages(&conn, &session(), &[remote], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.pulled, 1);
        assert!(pages::get_page(&conn, "remote-page-1").unwrap().is_some());
    }

    #[test]
    fn plan_pages_deletes_local_clean_page_when_deleted_on_another_device() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        let page = pages::create_page(&conn, &workspace.id, "Vai sumir remotamente").unwrap();
        record::mark_synced(&conn, SyncTable::Pages, &page.id, &page.updated_at).unwrap();

        let (to_push, summary) = plan_pages(&conn, &session(), &[], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.deleted, 1);
        assert!(pages::get_page(&conn, &page.id).unwrap().is_none());
    }

    #[test]
    fn plan_pages_does_not_resurrect_a_page_deleted_locally_but_still_present_remotely() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        record::mark_synced(&conn, SyncTable::Workspaces, &workspace.id, &workspace.updated_at).unwrap();

        let remote = RemotePageRow {
            id: "deleted-elsewhere-not-yet".to_string(),
            user_id: "user-1".to_string(),
            workspace_id: workspace.id.clone(),
            title: "Apagada localmente".to_string(),
            content: "{}".to_string(),
            position: 0.0,
            icon_emoji: None,
            icon_image_url: None,
            banner_url: None,
            banner_position_y: None,
            created_at: "2026-01-01T00:00:00Z".to_string(),
            updated_at: "2026-01-01T00:00:00Z".to_string(),
        };
        let deleted_ids = vec!["deleted-elsewhere-not-yet".to_string()];

        let (to_push, summary) = plan_pages(&conn, &session(), &[remote], &deleted_ids).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.pulled, 0);
        assert!(pages::get_page(&conn, "deleted-elsewhere-not-yet").unwrap().is_none());
    }

    #[test]
    fn plan_pages_keeps_local_copy_on_conflict_and_pulls_remote_into_original() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Workspace").unwrap();
        let page = pages::create_page(&conn, &workspace.id, "Notas do projeto").unwrap();
        record::mark_synced(&conn, SyncTable::Pages, &page.id, &page.updated_at).unwrap();
        let edited = pages::update_page(&conn, &page.id, None, Some(r#"{"local":true}"#))
            .unwrap()
            .unwrap();

        let remote = RemotePageRow {
            id: page.id.clone(),
            user_id: "user-1".to_string(),
            workspace_id: workspace.id.clone(),
            title: "Notas do projeto".to_string(),
            content: r#"{"remote":true}"#.to_string(),
            position: page.position,
            icon_emoji: None,
            icon_image_url: None,
            banner_url: None,
            banner_position_y: None,
            created_at: page.created_at.clone(),
            updated_at: "2999-01-01T00:00:00Z".to_string(),
        };

        let (to_push, summary) = plan_pages(&conn, &session(), &[remote], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.conflicts, 1);

        let original = pages::get_page(&conn, &page.id).unwrap().unwrap();
        assert_eq!(original.content, r#"{"remote":true}"#);

        let all_pages = pages::list_pages(&conn).unwrap();
        assert_eq!(all_pages.len(), 2);
        let copy = all_pages.iter().find(|p| p.id != page.id).unwrap();
        assert!(copy.title.starts_with("Notas do projeto (conflito"));
        assert_eq!(copy.content, edited.content);
    }

    #[test]
    fn plan_workspaces_queues_push_for_dirty_local_workspace_absent_remotely() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Trabalho").unwrap();

        let (to_push, summary) = plan_workspaces(&conn, &session(), &[], &[]).unwrap();

        assert_eq!(to_push.len(), 1);
        assert_eq!(to_push[0].id, workspace.id);
        assert_eq!(summary.pulled, 0);
    }

    #[test]
    fn plan_workspaces_pulls_when_remote_is_newer_and_local_is_clean() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Original").unwrap();
        record::mark_synced(&conn, SyncTable::Workspaces, &workspace.id, &workspace.updated_at).unwrap();

        let remote = RemoteWorkspaceRow {
            id: workspace.id.clone(),
            user_id: "user-1".to_string(),
            title: "Renomeado em outro device".to_string(),
            position: workspace.position,
            created_at: workspace.created_at.clone(),
            updated_at: "2999-01-01T00:00:00Z".to_string(),
        };

        let (to_push, summary) = plan_workspaces(&conn, &session(), &[remote], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.pulled, 1);
        let updated = workspaces::get_workspace(&conn, &workspace.id).unwrap().unwrap();
        assert_eq!(updated.title, "Renomeado em outro device");
    }

    #[test]
    fn plan_workspaces_deletes_local_clean_workspace_when_deleted_on_another_device() {
        let conn = open_test_connection().unwrap();
        let workspace = workspaces::create_workspace(&conn, "Vai sumir remotamente").unwrap();
        record::mark_synced(&conn, SyncTable::Workspaces, &workspace.id, &workspace.updated_at).unwrap();

        let (to_push, summary) = plan_workspaces(&conn, &session(), &[], &[]).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.deleted, 1);
        assert!(workspaces::get_workspace(&conn, &workspace.id).unwrap().is_none());
    }

    #[test]
    fn plan_workspaces_does_not_resurrect_a_workspace_deleted_locally_but_still_present_remotely() {
        let conn = open_test_connection().unwrap();

        let remote = RemoteWorkspaceRow {
            id: "deleted-elsewhere-not-yet".to_string(),
            user_id: "user-1".to_string(),
            title: "Apagado localmente".to_string(),
            position: 0.0,
            created_at: "2026-01-01T00:00:00Z".to_string(),
            updated_at: "2026-01-01T00:00:00Z".to_string(),
        };
        let deleted_ids = vec!["deleted-elsewhere-not-yet".to_string()];

        let (to_push, summary) = plan_workspaces(&conn, &session(), &[remote], &deleted_ids).unwrap();

        assert!(to_push.is_empty());
        assert_eq!(summary.pulled, 0);
        assert!(workspaces::get_workspace(&conn, "deleted-elsewhere-not-yet").unwrap().is_none());
    }
}
