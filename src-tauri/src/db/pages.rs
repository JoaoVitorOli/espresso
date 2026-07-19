use rusqlite::{params, Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Page {
    pub id: String,
    pub parent_id: Option<String>,
    pub title: String,
    pub content: String,
    pub position: f64,
    pub created_at: String,
    pub updated_at: String,
}

const SELECT_COLUMNS: &str = "id, parent_id, title, content, position, created_at, updated_at";

fn row_to_page(row: &Row) -> rusqlite::Result<Page> {
    Ok(Page {
        id: row.get(0)?,
        parent_id: row.get(1)?,
        title: row.get(2)?,
        content: row.get(3)?,
        position: row.get(4)?,
        created_at: row.get(5)?,
        updated_at: row.get(6)?,
    })
}

fn now() -> String {
    chrono::Utc::now().to_rfc3339()
}

fn next_position(conn: &Connection, parent_id: Option<&str>) -> rusqlite::Result<f64> {
    conn.query_row(
        "SELECT COALESCE(MAX(position), -1.0) + 1.0 FROM pages WHERE parent_id IS ?1",
        params![parent_id],
        |row| row.get(0),
    )
}

pub fn create_page(conn: &Connection, parent_id: Option<&str>, title: &str) -> rusqlite::Result<Page> {
    let id = uuid::Uuid::new_v4().to_string();
    let position = next_position(conn, parent_id)?;
    let timestamp = now();

    conn.execute(
        "INSERT INTO pages (id, parent_id, title, content, position, created_at, updated_at)
         VALUES (?1, ?2, ?3, '{}', ?4, ?5, ?5)",
        params![id, parent_id, title, position, timestamp],
    )?;

    Ok(Page {
        id,
        parent_id: parent_id.map(str::to_string),
        title: title.to_string(),
        content: "{}".to_string(),
        position,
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
            updated_at = ?4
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
    Ok(changed > 0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;

    #[test]
    fn create_page_persists_with_generated_id_and_timestamps() {
        let conn = open_test_connection().unwrap();

        let page = create_page(&conn, None, "Minha primeira página").unwrap();

        assert!(!page.id.is_empty());
        assert_eq!(page.title, "Minha primeira página");
        assert_eq!(page.content, "{}");
        assert_eq!(page.parent_id, None);
        assert_eq!(page.created_at, page.updated_at);
    }

    #[test]
    fn create_page_assigns_increasing_position_among_siblings() {
        let conn = open_test_connection().unwrap();

        let first = create_page(&conn, None, "Primeira").unwrap();
        let second = create_page(&conn, None, "Segunda").unwrap();

        assert!(second.position > first.position);
    }

    #[test]
    fn create_page_tracks_own_position_scope_per_parent() {
        let conn = open_test_connection().unwrap();
        let parent = create_page(&conn, None, "Pai").unwrap();

        // Root-level siblings shouldn't affect the child's position numbering.
        create_page(&conn, None, "Outra raiz").unwrap();
        let child = create_page(&conn, Some(parent.id.as_str()), "Filho").unwrap();

        assert_eq!(child.position, 0.0);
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
        let created = create_page(&conn, None, "Nota").unwrap();

        let fetched = get_page(&conn, &created.id).unwrap();

        assert_eq!(fetched, Some(created));
    }

    #[test]
    fn list_pages_orders_by_position() {
        let conn = open_test_connection().unwrap();
        let a = create_page(&conn, None, "A").unwrap();
        let b = create_page(&conn, None, "B").unwrap();

        let pages = list_pages(&conn).unwrap();

        assert_eq!(
            pages.iter().map(|p| p.id.clone()).collect::<Vec<_>>(),
            vec![a.id, b.id]
        );
    }

    #[test]
    fn update_page_changes_title_and_content_and_bumps_updated_at() {
        let conn = open_test_connection().unwrap();
        let created = create_page(&conn, None, "Original").unwrap();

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
        let created = create_page(&conn, None, "Título original").unwrap();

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
        let created = create_page(&conn, None, "Pra apagar").unwrap();

        let deleted = delete_page(&conn, &created.id).unwrap();

        assert!(deleted);
        assert_eq!(get_page(&conn, &created.id).unwrap(), None);
    }

    #[test]
    fn delete_page_cascades_to_children() {
        let conn = open_test_connection().unwrap();
        let parent = create_page(&conn, None, "Pai").unwrap();
        let child = create_page(&conn, Some(parent.id.as_str()), "Filho").unwrap();

        delete_page(&conn, &parent.id).unwrap();

        assert_eq!(get_page(&conn, &child.id).unwrap(), None);
    }

    #[test]
    fn delete_page_returns_false_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let deleted = delete_page(&conn, "missing").unwrap();

        assert!(!deleted);
    }
}
