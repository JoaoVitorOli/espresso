use rusqlite::{params, Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Page {
    pub id: String,
    pub workspace_id: String,
    pub title: String,
    pub content: String,
    pub position: f64,
    pub icon_emoji: Option<String>,
    pub icon_image_url: Option<String>,
    pub banner_url: Option<String>,
    pub banner_position_y: Option<f64>,
    pub created_at: String,
    pub updated_at: String,
}

const SELECT_COLUMNS: &str = "id, workspace_id, title, content, position, icon_emoji, icon_image_url, banner_url, banner_position_y, created_at, updated_at";

fn row_to_page(row: &Row) -> rusqlite::Result<Page> {
    Ok(Page {
        id: row.get(0)?,
        workspace_id: row.get(1)?,
        title: row.get(2)?,
        content: row.get(3)?,
        position: row.get(4)?,
        icon_emoji: row.get(5)?,
        icon_image_url: row.get(6)?,
        banner_url: row.get(7)?,
        banner_position_y: row.get(8)?,
        created_at: row.get(9)?,
        updated_at: row.get(10)?,
    })
}

fn now() -> String {
    chrono::Utc::now().to_rfc3339()
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SortBy {
    Title,
    CreatedAt,
}

fn next_position(conn: &Connection, workspace_id: &str) -> rusqlite::Result<f64> {
    conn.query_row(
        "SELECT COALESCE(MAX(position), -1.0) + 1.0 FROM pages WHERE workspace_id = ?1",
        params![workspace_id],
        |row| row.get(0),
    )
}

pub fn create_page(conn: &Connection, workspace_id: &str, title: &str) -> rusqlite::Result<Page> {
    let id = uuid::Uuid::new_v4().to_string();
    let position = next_position(conn, workspace_id)?;
    let timestamp = now();

    conn.execute(
        "INSERT INTO pages (id, workspace_id, title, content, position, created_at, updated_at)
         VALUES (?1, ?2, ?3, '{}', ?4, ?5, ?5)",
        params![id, workspace_id, title, position, timestamp],
    )?;

    Ok(Page {
        id,
        workspace_id: workspace_id.to_string(),
        title: title.to_string(),
        content: "{}".to_string(),
        position,
        icon_emoji: None,
        icon_image_url: None,
        banner_url: None,
        banner_position_y: None,
        created_at: timestamp.clone(),
        updated_at: timestamp,
    })
}

pub fn get_page(conn: &Connection, id: &str) -> rusqlite::Result<Option<Page>> {
    conn.query_row(
        &format!("SELECT {SELECT_COLUMNS} FROM pages WHERE id = ?1"),
        params![id],
        row_to_page,
    )
    .optional()
}

pub fn list_pages(conn: &Connection) -> rusqlite::Result<Vec<Page>> {
    let mut stmt = conn.prepare(&format!("SELECT {SELECT_COLUMNS} FROM pages ORDER BY position"))?;
    let rows = stmt.query_map([], row_to_page)?;
    rows.collect()
}

pub fn update_page(
    conn: &Connection,
    id: &str,
    title: Option<&str>,
    content: Option<&str>,
) -> rusqlite::Result<Option<Page>> {
    if title.is_none() && content.is_none() {
        return get_page(conn, id);
    }

    let timestamp = now();
    let changed = conn.execute(
        "UPDATE pages SET
            title = COALESCE(?2, title),
            content = COALESCE(?3, content),
            updated_at = ?4,
            dirty = 1
         WHERE id = ?1",
        params![id, title, content, timestamp],
    )?;

    if changed == 0 {
        return Ok(None);
    }

    get_page(conn, id)
}

pub fn delete_page(conn: &Connection, id: &str) -> rusqlite::Result<bool> {
    let changed = conn.execute("DELETE FROM pages WHERE id = ?1", params![id])?;
    if changed > 0 {
        record_tombstone(conn, id)?;
    }
    Ok(changed > 0)
}

fn record_tombstone(conn: &Connection, page_id: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO deleted_records (table_name, record_id, deleted_at) VALUES ('pages', ?1, ?2)
         ON CONFLICT(table_name, record_id) DO UPDATE SET deleted_at = excluded.deleted_at",
        params![page_id, now()],
    )?;
    Ok(())
}

pub(crate) fn list_page_ids_in_workspace(conn: &Connection, workspace_id: &str) -> rusqlite::Result<Vec<String>> {
    let mut stmt = conn.prepare("SELECT id FROM pages WHERE workspace_id = ?1 ORDER BY position")?;
    let rows = stmt.query_map(params![workspace_id], |row| row.get(0))?;
    rows.collect()
}

fn renumber_pages(conn: &Connection, ids: &[String], timestamp: &str) -> rusqlite::Result<()> {
    for (index, id) in ids.iter().enumerate() {
        conn.execute(
            "UPDATE pages SET position = ?1, updated_at = ?2, dirty = 1 WHERE id = ?3",
            params![index as f64, timestamp, id],
        )?;
    }
    Ok(())
}

pub fn move_page(
    conn: &Connection,
    id: &str,
    workspace_id: &str,
    index: i64,
) -> rusqlite::Result<Option<Page>> {
    let Some(page) = get_page(conn, id)? else {
        return Ok(None);
    };

    let old_workspace_id = page.workspace_id.clone();
    let timestamp = now();

    let mut new_siblings: Vec<String> = list_page_ids_in_workspace(conn, workspace_id)?
        .into_iter()
        .filter(|page_id| page_id != id)
        .collect();
    let insert_at = index.clamp(0, new_siblings.len() as i64) as usize;
    new_siblings.insert(insert_at, id.to_string());

    conn.execute(
        "UPDATE pages SET workspace_id = ?1, dirty = 1 WHERE id = ?2",
        params![workspace_id, id],
    )?;
    renumber_pages(conn, &new_siblings, &timestamp)?;

    if old_workspace_id != workspace_id {
        let old_siblings = list_page_ids_in_workspace(conn, &old_workspace_id)?;
        renumber_pages(conn, &old_siblings, &timestamp)?;
    }

    get_page(conn, id)
}

pub fn sort_pages(conn: &Connection, workspace_id: &str, sort_by: SortBy) -> rusqlite::Result<()> {
    let order_by = match sort_by {
        SortBy::Title => "title COLLATE NOCASE",
        SortBy::CreatedAt => "created_at",
    };
    let mut stmt = conn.prepare(&format!(
        "SELECT id FROM pages WHERE workspace_id = ?1 ORDER BY {order_by}"
    ))?;
    let ids: Vec<String> = stmt.query_map(params![workspace_id], |row| row.get(0))?.collect::<rusqlite::Result<_>>()?;

    renumber_pages(conn, &ids, &now())
}

pub fn set_page_icon(
    conn: &Connection,
    id: &str,
    icon_emoji: Option<&str>,
    icon_image_url: Option<&str>,
) -> rusqlite::Result<Option<Page>> {
    let timestamp = now();
    let changed = conn.execute(
        "UPDATE pages SET icon_emoji = ?2, icon_image_url = ?3, updated_at = ?4, dirty = 1 WHERE id = ?1",
        params![id, icon_emoji, icon_image_url, timestamp],
    )?;

    if changed == 0 {
        return Ok(None);
    }

    get_page(conn, id)
}

pub fn set_page_banner(
    conn: &Connection,
    id: &str,
    banner_url: Option<&str>,
    banner_position_y: Option<f64>,
) -> rusqlite::Result<Option<Page>> {
    let timestamp = now();
    let changed = conn.execute(
        "UPDATE pages SET banner_url = ?2, banner_position_y = ?3, updated_at = ?4, dirty = 1 WHERE id = ?1",
        params![id, banner_url, banner_position_y, timestamp],
    )?;

    if changed == 0 {
        return Ok(None);
    }

    get_page(conn, id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;
    use crate::db::workspaces::create_workspace;

    #[test]
    fn create_page_persists_with_generated_id_and_timestamps() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let page = create_page(&conn, &workspace.id, "Minha primeira página").unwrap();

        assert!(!page.id.is_empty());
        assert_eq!(page.title, "Minha primeira página");
        assert_eq!(page.content, "{}");
        assert_eq!(page.workspace_id, workspace.id);
        assert_eq!(page.created_at, page.updated_at);
    }

    #[test]
    fn create_page_assigns_increasing_position_among_siblings() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let first = create_page(&conn, &workspace.id, "Primeira").unwrap();
        let second = create_page(&conn, &workspace.id, "Segunda").unwrap();

        assert!(second.position > first.position);
    }

    #[test]
    fn create_page_tracks_own_position_scope_per_workspace() {
        let conn = open_test_connection().unwrap();
        let a = create_workspace(&conn, "A").unwrap();
        let b = create_workspace(&conn, "B").unwrap();

        create_page(&conn, &a.id, "Página em A").unwrap();
        let page_in_b = create_page(&conn, &b.id, "Primeira em B").unwrap();

        assert_eq!(page_in_b.position, 0.0);
    }

    #[test]
    fn get_page_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let result = get_page(&conn, "does-not-exist").unwrap();

        assert_eq!(result, None);
    }

    #[test]
    fn get_page_returns_created_page() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let created = create_page(&conn, &workspace.id, "Nota").unwrap();

        let fetched = get_page(&conn, &created.id).unwrap();

        assert_eq!(fetched, Some(created));
    }

    #[test]
    fn list_pages_orders_by_position() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let a = create_page(&conn, &workspace.id, "A").unwrap();
        let b = create_page(&conn, &workspace.id, "B").unwrap();

        let pages = list_pages(&conn).unwrap();

        assert_eq!(
            pages.iter().map(|p| p.id.clone()).collect::<Vec<_>>(),
            vec![a.id, b.id]
        );
    }

    #[test]
    fn update_page_changes_title_and_content_and_bumps_updated_at() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let created = create_page(&conn, &workspace.id, "Original").unwrap();

        let updated = update_page(&conn, &created.id, Some("Novo título"), Some(r#"{"a":1}"#))
            .unwrap()
            .unwrap();

        assert_eq!(updated.title, "Novo título");
        assert_eq!(updated.content, r#"{"a":1}"#);
        assert!(updated.updated_at >= created.updated_at);
    }

    #[test]
    fn update_page_only_touches_provided_fields() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let created = create_page(&conn, &workspace.id, "Título original").unwrap();

        let updated = update_page(&conn, &created.id, None, Some(r#"{"b":2}"#))
            .unwrap()
            .unwrap();

        assert_eq!(updated.title, "Título original");
        assert_eq!(updated.content, r#"{"b":2}"#);
    }

    #[test]
    fn update_page_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let result = update_page(&conn, "missing", Some("x"), None).unwrap();

        assert_eq!(result, None);
    }

    #[test]
    fn delete_page_removes_page() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let created = create_page(&conn, &workspace.id, "Pra apagar").unwrap();

        let deleted = delete_page(&conn, &created.id).unwrap();

        assert!(deleted);
        assert_eq!(get_page(&conn, &created.id).unwrap(), None);
    }

    #[test]
    fn delete_page_returns_false_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let deleted = delete_page(&conn, "missing").unwrap();

        assert!(!deleted);
    }

    #[test]
    fn delete_page_records_a_tombstone_for_sync() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let created = create_page(&conn, &workspace.id, "Pra apagar").unwrap();

        delete_page(&conn, &created.id).unwrap();

        let count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM deleted_records WHERE table_name = 'pages' AND record_id = ?1",
                params![created.id],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(count, 1);
    }

    #[test]
    fn delete_page_does_not_record_tombstone_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        delete_page(&conn, "missing").unwrap();

        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM deleted_records", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 0);
    }

    #[test]
    fn move_page_reorders_within_same_workspace() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let a = create_page(&conn, &workspace.id, "A").unwrap();
        let b = create_page(&conn, &workspace.id, "B").unwrap();
        let c = create_page(&conn, &workspace.id, "C").unwrap();

        move_page(&conn, &c.id, &workspace.id, 0).unwrap();

        let ids = list_page_ids_in_workspace(&conn, &workspace.id).unwrap();
        assert_eq!(ids, vec![c.id, a.id, b.id]);
    }

    #[test]
    fn move_page_moves_across_workspaces() {
        let conn = open_test_connection().unwrap();
        let source = create_workspace(&conn, "Origem").unwrap();
        let target = create_workspace(&conn, "Destino").unwrap();
        let page = create_page(&conn, &source.id, "Página").unwrap();

        let moved = move_page(&conn, &page.id, &target.id, 0).unwrap().unwrap();

        assert_eq!(moved.workspace_id, target.id);
        assert!(list_page_ids_in_workspace(&conn, &source.id).unwrap().is_empty());
    }

    #[test]
    fn move_page_compacts_positions_of_old_siblings_left_behind() {
        let conn = open_test_connection().unwrap();
        let source = create_workspace(&conn, "Origem").unwrap();
        let target = create_workspace(&conn, "Destino").unwrap();
        let a = create_page(&conn, &source.id, "A").unwrap();
        let b = create_page(&conn, &source.id, "B").unwrap();
        let c = create_page(&conn, &source.id, "C").unwrap();

        move_page(&conn, &a.id, &target.id, 0).unwrap();

        let remaining = list_pages(&conn)
            .unwrap()
            .into_iter()
            .filter(|p| p.workspace_id == source.id)
            .map(|p| (p.id, p.position))
            .collect::<Vec<_>>();
        assert_eq!(remaining, vec![(b.id, 0.0), (c.id, 1.0)]);
    }

    #[test]
    fn move_page_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let result = move_page(&conn, "missing", &workspace.id, 0).unwrap();

        assert_eq!(result, None);
    }

    #[test]
    fn sort_pages_orders_alphabetically_case_insensitive() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let banana = create_page(&conn, &workspace.id, "banana").unwrap();
        let acai = create_page(&conn, &workspace.id, "Açaí").unwrap();
        let cafe = create_page(&conn, &workspace.id, "café").unwrap();

        sort_pages(&conn, &workspace.id, SortBy::Title).unwrap();

        let ids = list_page_ids_in_workspace(&conn, &workspace.id).unwrap();
        assert_eq!(ids, vec![acai.id, banana.id, cafe.id]);
    }

    #[test]
    fn sort_pages_orders_by_created_at_oldest_first() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let first = create_page(&conn, &workspace.id, "Z - primeira criada").unwrap();
        let second = create_page(&conn, &workspace.id, "A - segunda criada").unwrap();
        move_page(&conn, &second.id, &workspace.id, 0).unwrap();

        sort_pages(&conn, &workspace.id, SortBy::CreatedAt).unwrap();

        let ids = list_page_ids_in_workspace(&conn, &workspace.id).unwrap();
        assert_eq!(ids, vec![first.id, second.id]);
    }

    #[test]
    fn sort_pages_only_affects_given_workspace() {
        let conn = open_test_connection().unwrap();
        let a = create_workspace(&conn, "A").unwrap();
        let b = create_workspace(&conn, "B").unwrap();
        let b_only = create_page(&conn, &b.id, "b").unwrap();
        create_page(&conn, &a.id, "z").unwrap();
        create_page(&conn, &a.id, "a").unwrap();

        sort_pages(&conn, &a.id, SortBy::Title).unwrap();

        let b_ids = list_page_ids_in_workspace(&conn, &b.id).unwrap();
        assert_eq!(b_ids, vec![b_only.id]);
    }

    #[test]
    fn sort_pages_renumbers_positions_sequentially() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        create_page(&conn, &workspace.id, "b").unwrap();
        create_page(&conn, &workspace.id, "a").unwrap();

        sort_pages(&conn, &workspace.id, SortBy::Title).unwrap();

        let positions = list_pages(&conn)
            .unwrap()
            .into_iter()
            .map(|p| p.position)
            .collect::<Vec<_>>();
        assert_eq!(positions, vec![0.0, 1.0]);
    }

    #[test]
    fn create_page_has_no_icon_by_default() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        assert_eq!(page.icon_emoji, None);
        assert_eq!(page.icon_image_url, None);
    }

    #[test]
    fn set_page_icon_sets_emoji() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        let updated = set_page_icon(&conn, &page.id, Some("☕"), None).unwrap().unwrap();

        assert_eq!(updated.icon_emoji, Some("☕".to_string()));
        assert_eq!(updated.icon_image_url, None);
    }

    #[test]
    fn set_page_icon_switching_to_image_clears_emoji() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        set_page_icon(&conn, &page.id, Some("☕"), None).unwrap();

        let updated = set_page_icon(&conn, &page.id, None, Some("/path/icon.png"))
            .unwrap()
            .unwrap();

        assert_eq!(updated.icon_emoji, None);
        assert_eq!(updated.icon_image_url, Some("/path/icon.png".to_string()));
    }

    #[test]
    fn set_page_icon_with_both_none_clears_icon() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        set_page_icon(&conn, &page.id, Some("☕"), None).unwrap();

        let updated = set_page_icon(&conn, &page.id, None, None).unwrap().unwrap();

        assert_eq!(updated.icon_emoji, None);
        assert_eq!(updated.icon_image_url, None);
    }

    #[test]
    fn set_page_icon_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let result = set_page_icon(&conn, "missing", Some("☕"), None).unwrap();

        assert_eq!(result, None);
    }

    #[test]
    fn create_page_has_no_banner_by_default() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        assert_eq!(page.banner_url, None);
        assert_eq!(page.banner_position_y, None);
    }

    #[test]
    fn set_page_banner_sets_url_and_position() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        let updated = set_page_banner(&conn, &page.id, Some("https://example.com/a.jpg"), Some(50.0))
            .unwrap()
            .unwrap();

        assert_eq!(updated.banner_url, Some("https://example.com/a.jpg".to_string()));
        assert_eq!(updated.banner_position_y, Some(50.0));
    }

    #[test]
    fn set_page_banner_repositions_without_changing_url() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        set_page_banner(&conn, &page.id, Some("https://example.com/a.jpg"), Some(50.0)).unwrap();

        let updated = set_page_banner(&conn, &page.id, Some("https://example.com/a.jpg"), Some(80.0))
            .unwrap()
            .unwrap();

        assert_eq!(updated.banner_url, Some("https://example.com/a.jpg".to_string()));
        assert_eq!(updated.banner_position_y, Some(80.0));
    }

    #[test]
    fn set_page_banner_with_both_none_clears_banner() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        set_page_banner(&conn, &page.id, Some("https://example.com/a.jpg"), Some(50.0)).unwrap();

        let updated = set_page_banner(&conn, &page.id, None, None).unwrap().unwrap();

        assert_eq!(updated.banner_url, None);
        assert_eq!(updated.banner_position_y, None);
    }

    #[test]
    fn set_page_banner_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let result = set_page_banner(&conn, "missing", Some("https://example.com/a.jpg"), Some(50.0)).unwrap();

        assert_eq!(result, None);
    }
}
