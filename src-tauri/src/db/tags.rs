use rusqlite::{params, Connection, Row};
use serde::{Deserialize, Serialize};

const DEFAULT_TAG_COLOR: &str = "primary";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Tag {
    pub id: String,
    pub name: String,
    pub color: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PageTag {
    pub page_id: String,
    pub tag_id: String,
}

fn row_to_tag(row: &Row) -> rusqlite::Result<Tag> {
    Ok(Tag {
        id: row.get(0)?,
        name: row.get(1)?,
        color: row.get(2)?,
    })
}

pub fn create_tag(conn: &Connection, name: &str) -> rusqlite::Result<Tag> {
    let id = uuid::Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO tags (id, name, color) VALUES (?1, ?2, ?3)",
        params![id, name, DEFAULT_TAG_COLOR],
    )?;
    Ok(Tag {
        id,
        name: name.to_string(),
        color: DEFAULT_TAG_COLOR.to_string(),
    })
}

pub fn list_tags(conn: &Connection) -> rusqlite::Result<Vec<Tag>> {
    let mut stmt = conn.prepare("SELECT id, name, color FROM tags ORDER BY name")?;
    let rows = stmt.query_map([], row_to_tag)?;
    rows.collect()
}

pub fn delete_tag(conn: &Connection, id: &str) -> rusqlite::Result<bool> {
    let changed = conn.execute("DELETE FROM tags WHERE id = ?1", params![id])?;
    Ok(changed > 0)
}

pub fn add_page_tag(conn: &Connection, page_id: &str, tag_id: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT OR IGNORE INTO page_tags (page_id, tag_id) VALUES (?1, ?2)",
        params![page_id, tag_id],
    )?;
    Ok(())
}

pub fn remove_page_tag(conn: &Connection, page_id: &str, tag_id: &str) -> rusqlite::Result<()> {
    conn.execute(
        "DELETE FROM page_tags WHERE page_id = ?1 AND tag_id = ?2",
        params![page_id, tag_id],
    )?;
    Ok(())
}

pub fn list_page_tags(conn: &Connection) -> rusqlite::Result<Vec<PageTag>> {
    let mut stmt = conn.prepare("SELECT page_id, tag_id FROM page_tags")?;
    let rows = stmt.query_map([], |row| {
        Ok(PageTag {
            page_id: row.get(0)?,
            tag_id: row.get(1)?,
        })
    })?;
    rows.collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;
    use crate::db::pages::create_page;
    use crate::db::workspaces::create_workspace;

    #[test]
    fn create_tag_persists_with_generated_id_and_default_color() {
        let conn = open_test_connection().unwrap();

        let tag = create_tag(&conn, "receitas").unwrap();

        assert!(!tag.id.is_empty());
        assert_eq!(tag.name, "receitas");
        assert_eq!(tag.color, DEFAULT_TAG_COLOR);
    }

    #[test]
    fn list_tags_orders_by_name() {
        let conn = open_test_connection().unwrap();
        create_tag(&conn, "zebra").unwrap();
        create_tag(&conn, "abacaxi").unwrap();

        let tags = list_tags(&conn).unwrap();

        assert_eq!(
            tags.iter().map(|t| t.name.clone()).collect::<Vec<_>>(),
            vec!["abacaxi".to_string(), "zebra".to_string()]
        );
    }

    #[test]
    fn delete_tag_removes_it() {
        let conn = open_test_connection().unwrap();
        let tag = create_tag(&conn, "receitas").unwrap();

        let deleted = delete_tag(&conn, &tag.id).unwrap();

        assert!(deleted);
        assert_eq!(list_tags(&conn).unwrap(), Vec::new());
    }

    #[test]
    fn delete_tag_returns_false_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        assert!(!delete_tag(&conn, "missing").unwrap());
    }

    #[test]
    fn add_page_tag_associates_tag_with_page() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        let tag = create_tag(&conn, "receitas").unwrap();

        add_page_tag(&conn, &page.id, &tag.id).unwrap();

        assert_eq!(
            list_page_tags(&conn).unwrap(),
            vec![PageTag {
                page_id: page.id,
                tag_id: tag.id
            }]
        );
    }

    #[test]
    fn add_page_tag_is_idempotent() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        let tag = create_tag(&conn, "receitas").unwrap();

        add_page_tag(&conn, &page.id, &tag.id).unwrap();
        add_page_tag(&conn, &page.id, &tag.id).unwrap();

        assert_eq!(list_page_tags(&conn).unwrap().len(), 1);
    }

    #[test]
    fn remove_page_tag_removes_the_association() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        let tag = create_tag(&conn, "receitas").unwrap();
        add_page_tag(&conn, &page.id, &tag.id).unwrap();

        remove_page_tag(&conn, &page.id, &tag.id).unwrap();

        assert_eq!(list_page_tags(&conn).unwrap(), Vec::new());
    }

    #[test]
    fn deleting_a_tag_cascades_to_page_tags() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        let tag = create_tag(&conn, "receitas").unwrap();
        add_page_tag(&conn, &page.id, &tag.id).unwrap();

        delete_tag(&conn, &tag.id).unwrap();

        assert_eq!(list_page_tags(&conn).unwrap(), Vec::new());
    }
}
