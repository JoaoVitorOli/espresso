use rusqlite::{params, Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Workspace {
    pub id: String,
    pub title: String,
    pub position: f64,
    pub created_at: String,
    pub updated_at: String,
}

const SELECT_COLUMNS: &str = "id, title, position, created_at, updated_at";

fn row_to_workspace(row: &Row) -> rusqlite::Result<Workspace> {
    Ok(Workspace {
        id: row.get(0)?,
        title: row.get(1)?,
        position: row.get(2)?,
        created_at: row.get(3)?,
        updated_at: row.get(4)?,
    })
}

fn now() -> String {
    chrono::Utc::now().to_rfc3339()
}

fn next_position(conn: &Connection) -> rusqlite::Result<f64> {
    conn.query_row(
        "SELECT COALESCE(MAX(position), -1.0) + 1.0 FROM workspaces",
        [],
        |row| row.get(0),
    )
}

pub fn create_workspace(conn: &Connection, title: &str) -> rusqlite::Result<Workspace> {
    let id = uuid::Uuid::new_v4().to_string();
    let position = next_position(conn)?;
    let timestamp = now();

    conn.execute(
        "INSERT INTO workspaces (id, title, position, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?4)",
        params![id, title, position, timestamp],
    )?;

    Ok(Workspace {
        id,
        title: title.to_string(),
        position,
        created_at: timestamp.clone(),
        updated_at: timestamp,
    })
}

pub fn get_workspace(conn: &Connection, id: &str) -> rusqlite::Result<Option<Workspace>> {
    conn.query_row(
        &format!("SELECT {SELECT_COLUMNS} FROM workspaces WHERE id = ?1"),
        params![id],
        row_to_workspace,
    )
    .optional()
}

pub fn list_workspaces(conn: &Connection) -> rusqlite::Result<Vec<Workspace>> {
    let mut stmt = conn.prepare(&format!("SELECT {SELECT_COLUMNS} FROM workspaces ORDER BY position"))?;
    let rows = stmt.query_map([], row_to_workspace)?;
    rows.collect()
}

pub fn update_workspace(
    conn: &Connection,
    id: &str,
    title: Option<&str>,
) -> rusqlite::Result<Option<Workspace>> {
    if title.is_none() {
        return get_workspace(conn, id);
    }

    let timestamp = now();
    let changed = conn.execute(
        "UPDATE workspaces SET title = COALESCE(?2, title), updated_at = ?3, dirty = 1 WHERE id = ?1",
        params![id, title, timestamp],
    )?;

    if changed == 0 {
        return Ok(None);
    }

    get_workspace(conn, id)
}

pub fn delete_workspace(conn: &Connection, id: &str) -> rusqlite::Result<bool> {
    let page_ids = crate::db::pages::list_page_ids_in_workspace(conn, id)?;
    let changed = conn.execute("DELETE FROM workspaces WHERE id = ?1", params![id])?;
    if changed > 0 {
        let timestamp = now();
        conn.execute(
            "INSERT INTO deleted_records (table_name, record_id, deleted_at) VALUES ('workspaces', ?1, ?2)
             ON CONFLICT(table_name, record_id) DO UPDATE SET deleted_at = excluded.deleted_at",
            params![id, timestamp],
        )?;
        for page_id in page_ids {
            conn.execute(
                "INSERT INTO deleted_records (table_name, record_id, deleted_at) VALUES ('pages', ?1, ?2)
                 ON CONFLICT(table_name, record_id) DO UPDATE SET deleted_at = excluded.deleted_at",
                params![page_id, timestamp],
            )?;
        }
    }
    Ok(changed > 0)
}

fn list_ids_ordered(conn: &Connection) -> rusqlite::Result<Vec<String>> {
    let mut stmt = conn.prepare("SELECT id FROM workspaces ORDER BY position")?;
    let rows = stmt.query_map([], |row| row.get(0))?;
    rows.collect()
}

pub fn move_workspace(conn: &Connection, id: &str, index: i64) -> rusqlite::Result<Option<Workspace>> {
    if get_workspace(conn, id)?.is_none() {
        return Ok(None);
    }

    let mut ids: Vec<String> = list_ids_ordered(conn)?
        .into_iter()
        .filter(|workspace_id| workspace_id != id)
        .collect();
    let insert_at = index.clamp(0, ids.len() as i64) as usize;
    ids.insert(insert_at, id.to_string());

    let timestamp = now();
    for (position, workspace_id) in ids.iter().enumerate() {
        conn.execute(
            "UPDATE workspaces SET position = ?1, updated_at = ?2, dirty = 1 WHERE id = ?3",
            params![position as f64, timestamp, workspace_id],
        )?;
    }

    get_workspace(conn, id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;

    #[test]
    fn create_workspace_persists_with_generated_id_and_timestamps() {
        let conn = open_test_connection().unwrap();

        let workspace = create_workspace(&conn, "Trabalho").unwrap();

        assert!(!workspace.id.is_empty());
        assert_eq!(workspace.title, "Trabalho");
        assert_eq!(workspace.created_at, workspace.updated_at);
    }

    #[test]
    fn create_workspace_assigns_increasing_position() {
        let conn = open_test_connection().unwrap();

        let first = create_workspace(&conn, "Primeiro").unwrap();
        let second = create_workspace(&conn, "Segundo").unwrap();

        assert!(second.position > first.position);
    }

    #[test]
    fn get_workspace_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        assert_eq!(get_workspace(&conn, "missing").unwrap(), None);
    }

    #[test]
    fn get_workspace_returns_created_workspace() {
        let conn = open_test_connection().unwrap();
        let created = create_workspace(&conn, "Pessoal").unwrap();

        assert_eq!(get_workspace(&conn, &created.id).unwrap(), Some(created));
    }

    #[test]
    fn list_workspaces_orders_by_position() {
        let conn = open_test_connection().unwrap();
        let a = create_workspace(&conn, "A").unwrap();
        let b = create_workspace(&conn, "B").unwrap();

        let workspaces = list_workspaces(&conn).unwrap();

        assert_eq!(
            workspaces.iter().map(|w| w.id.clone()).collect::<Vec<_>>(),
            vec![a.id, b.id]
        );
    }

    #[test]
    fn update_workspace_changes_title_and_bumps_updated_at() {
        let conn = open_test_connection().unwrap();
        let created = create_workspace(&conn, "Original").unwrap();

        let updated = update_workspace(&conn, &created.id, Some("Novo nome"))
            .unwrap()
            .unwrap();

        assert_eq!(updated.title, "Novo nome");
        assert!(updated.updated_at >= created.updated_at);
    }

    #[test]
    fn update_workspace_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        assert_eq!(update_workspace(&conn, "missing", Some("x")).unwrap(), None);
    }

    #[test]
    fn delete_workspace_removes_workspace() {
        let conn = open_test_connection().unwrap();
        let created = create_workspace(&conn, "Pra apagar").unwrap();

        assert!(delete_workspace(&conn, &created.id).unwrap());
        assert_eq!(get_workspace(&conn, &created.id).unwrap(), None);
    }

    #[test]
    fn delete_workspace_cascades_to_pages() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Projetos").unwrap();
        let page = crate::db::pages::create_page(&conn, &workspace.id, "Página").unwrap();

        delete_workspace(&conn, &workspace.id).unwrap();

        assert_eq!(crate::db::pages::get_page(&conn, &page.id).unwrap(), None);
    }

    #[test]
    fn delete_workspace_returns_false_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        assert!(!delete_workspace(&conn, "missing").unwrap());
    }

    #[test]
    fn delete_workspace_records_tombstones_for_itself_and_its_pages() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Projetos").unwrap();
        let page = crate::db::pages::create_page(&conn, &workspace.id, "Página").unwrap();

        delete_workspace(&conn, &workspace.id).unwrap();

        let mut stmt = conn
            .prepare("SELECT table_name, record_id FROM deleted_records ORDER BY table_name, record_id")
            .unwrap();
        let tombstones: Vec<(String, String)> = stmt
            .query_map([], |row| Ok((row.get(0)?, row.get(1)?)))
            .unwrap()
            .collect::<rusqlite::Result<_>>()
            .unwrap();

        assert!(tombstones.contains(&("pages".to_string(), page.id)));
        assert!(tombstones.contains(&("workspaces".to_string(), workspace.id)));
    }

    #[test]
    fn delete_workspace_does_not_record_tombstone_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        delete_workspace(&conn, "missing").unwrap();

        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM deleted_records", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 0);
    }

    #[test]
    fn move_workspace_reorders_among_siblings() {
        let conn = open_test_connection().unwrap();
        let a = create_workspace(&conn, "A").unwrap();
        let b = create_workspace(&conn, "B").unwrap();
        let c = create_workspace(&conn, "C").unwrap();

        move_workspace(&conn, &c.id, 0).unwrap();

        let ids = list_ids_ordered(&conn).unwrap();
        assert_eq!(ids, vec![c.id, a.id, b.id]);
    }

    #[test]
    fn move_workspace_returns_none_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        assert_eq!(move_workspace(&conn, "missing", 0).unwrap(), None);
    }
}
