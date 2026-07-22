use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BlockInput {
    pub id: String,
    pub parent_block_id: Option<String>,
    #[serde(rename = "type")]
    pub block_type: String,
    pub text: String,
    pub position: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkInput {
    pub source_block_id: String,
    pub target_page_id: String,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Backlink {
    pub source_page_id: String,
    pub source_page_title: String,
    pub block_text: String,
}

pub fn sync_page_blocks(
    conn: &Connection,
    page_id: &str,
    blocks: &[BlockInput],
    links: &[LinkInput],
) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM blocks WHERE page_id = ?1", params![page_id])?;
    conn.execute("DELETE FROM blocks_fts WHERE page_id = ?1", params![page_id])?;

    for block in blocks {
        conn.execute(
            "INSERT INTO blocks (id, page_id, parent_block_id, type, text, position)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                block.id,
                page_id,
                block.parent_block_id,
                block.block_type,
                block.text,
                block.position
            ],
        )?;
        conn.execute(
            "INSERT INTO blocks_fts (page_id, text) VALUES (?1, ?2)",
            params![page_id, block.text],
        )?;
    }

    for link in links {
        conn.execute(
            "INSERT INTO links (source_block_id, target_page_id) VALUES (?1, ?2)",
            params![link.source_block_id, link.target_page_id],
        )?;
    }

    Ok(())
}

pub fn list_backlinks(conn: &Connection, target_page_id: &str) -> rusqlite::Result<Vec<Backlink>> {
    let mut stmt = conn.prepare(
        "SELECT pages.id, pages.title, blocks.text
         FROM links
         JOIN blocks ON blocks.id = links.source_block_id
         JOIN pages ON pages.id = blocks.page_id
         WHERE links.target_page_id = ?1
         ORDER BY pages.title",
    )?;
    let rows = stmt.query_map(params![target_page_id], |row| {
        Ok(Backlink {
            source_page_id: row.get(0)?,
            source_page_title: row.get(1)?,
            block_text: row.get(2)?,
        })
    })?;
    rows.collect()
}

#[cfg(test)]
fn count_blocks_for_page(conn: &Connection, page_id: &str) -> i64 {
    conn.query_row(
        "SELECT COUNT(*) FROM blocks WHERE page_id = ?1",
        params![page_id],
        |row| row.get(0),
    )
    .unwrap()
}

#[cfg(test)]
fn count_fts_rows_for_page(conn: &Connection, page_id: &str) -> i64 {
    conn.query_row(
        "SELECT COUNT(*) FROM blocks_fts WHERE page_id = ?1",
        params![page_id],
        |row| row.get(0),
    )
    .unwrap()
}

#[cfg(test)]
fn count_links_from_page(conn: &Connection, page_id: &str) -> i64 {
    conn.query_row(
        "SELECT COUNT(*) FROM links
         JOIN blocks ON blocks.id = links.source_block_id
         WHERE blocks.page_id = ?1",
        params![page_id],
        |row| row.get(0),
    )
    .unwrap()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;
    use crate::db::pages::create_page;
    use crate::db::workspaces::create_workspace;

    fn setup_page(conn: &Connection) -> String {
        let workspace = create_workspace(conn, "Workspace").unwrap();
        create_page(conn, &workspace.id, "Página").unwrap().id
    }

    #[test]
    fn sync_page_blocks_inserts_blocks_and_fts_rows() {
        let conn = open_test_connection().unwrap();
        let page_id = setup_page(&conn);

        let blocks = vec![BlockInput {
            id: format!("{page_id}:0"),
            parent_block_id: None,
            block_type: "p".to_string(),
            text: "olá mundo".to_string(),
            position: 0.0,
        }];

        sync_page_blocks(&conn, &page_id, &blocks, &[]).unwrap();

        assert_eq!(count_blocks_for_page(&conn, &page_id), 1);
        assert_eq!(count_fts_rows_for_page(&conn, &page_id), 1);
    }

    #[test]
    fn sync_page_blocks_inserts_links() {
        let conn = open_test_connection().unwrap();
        let page_id = setup_page(&conn);
        let target = setup_page(&conn);

        let blocks = vec![BlockInput {
            id: format!("{page_id}:0"),
            parent_block_id: None,
            block_type: "p".to_string(),
            text: "ver outra página".to_string(),
            position: 0.0,
        }];
        let links = vec![LinkInput {
            source_block_id: format!("{page_id}:0"),
            target_page_id: target.clone(),
        }];

        sync_page_blocks(&conn, &page_id, &blocks, &links).unwrap();

        assert_eq!(count_links_from_page(&conn, &page_id), 1);
    }

    #[test]
    fn sync_page_blocks_replaces_previous_projection_for_the_page() {
        let conn = open_test_connection().unwrap();
        let page_id = setup_page(&conn);
        let target = setup_page(&conn);

        let first_blocks = vec![BlockInput {
            id: format!("{page_id}:0"),
            parent_block_id: None,
            block_type: "p".to_string(),
            text: "primeira versão".to_string(),
            position: 0.0,
        }];
        let first_links = vec![LinkInput {
            source_block_id: format!("{page_id}:0"),
            target_page_id: target.clone(),
        }];
        sync_page_blocks(&conn, &page_id, &first_blocks, &first_links).unwrap();

        let second_blocks = vec![BlockInput {
            id: format!("{page_id}:1"),
            parent_block_id: None,
            block_type: "p".to_string(),
            text: "segunda versão sem link".to_string(),
            position: 0.0,
        }];
        sync_page_blocks(&conn, &page_id, &second_blocks, &[]).unwrap();

        assert_eq!(count_blocks_for_page(&conn, &page_id), 1);
        assert_eq!(count_fts_rows_for_page(&conn, &page_id), 1);
        assert_eq!(count_links_from_page(&conn, &page_id), 0);
    }

    #[test]
    fn sync_page_blocks_preserves_parent_child_relationship() {
        let conn = open_test_connection().unwrap();
        let page_id = setup_page(&conn);

        let blocks = vec![
            BlockInput {
                id: format!("{page_id}:0"),
                parent_block_id: None,
                block_type: "ul".to_string(),
                text: "".to_string(),
                position: 0.0,
            },
            BlockInput {
                id: format!("{page_id}:1"),
                parent_block_id: Some(format!("{page_id}:0")),
                block_type: "li".to_string(),
                text: "item".to_string(),
                position: 0.0,
            },
        ];

        sync_page_blocks(&conn, &page_id, &blocks, &[]).unwrap();

        let parent_block_id: Option<String> = conn
            .query_row(
                "SELECT parent_block_id FROM blocks WHERE id = ?1",
                params![format!("{page_id}:1")],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(parent_block_id, Some(format!("{page_id}:0")));
    }

    #[test]
    fn list_backlinks_returns_pages_linking_to_the_target() {
        let conn = open_test_connection().unwrap();
        let source_id = setup_page(&conn);
        let target_id = setup_page(&conn);

        sync_page_blocks(
            &conn,
            &source_id,
            &[BlockInput {
                id: format!("{source_id}:0"),
                parent_block_id: None,
                block_type: "p".to_string(),
                text: "veja também a outra página".to_string(),
                position: 0.0,
            }],
            &[LinkInput {
                source_block_id: format!("{source_id}:0"),
                target_page_id: target_id.clone(),
            }],
        )
        .unwrap();

        let backlinks = list_backlinks(&conn, &target_id).unwrap();

        assert_eq!(backlinks.len(), 1);
        assert_eq!(backlinks[0].source_page_id, source_id);
        assert_eq!(backlinks[0].block_text, "veja também a outra página");
    }

    #[test]
    fn list_backlinks_returns_empty_when_no_page_links_to_target() {
        let conn = open_test_connection().unwrap();
        let target_id = setup_page(&conn);

        assert_eq!(list_backlinks(&conn, &target_id).unwrap(), Vec::new());
    }

    #[test]
    fn list_backlinks_excludes_stale_links_after_resync() {
        let conn = open_test_connection().unwrap();
        let source_id = setup_page(&conn);
        let target_id = setup_page(&conn);

        sync_page_blocks(
            &conn,
            &source_id,
            &[BlockInput {
                id: format!("{source_id}:0"),
                parent_block_id: None,
                block_type: "p".to_string(),
                text: "link antigo".to_string(),
                position: 0.0,
            }],
            &[LinkInput {
                source_block_id: format!("{source_id}:0"),
                target_page_id: target_id.clone(),
            }],
        )
        .unwrap();

        sync_page_blocks(
            &conn,
            &source_id,
            &[BlockInput {
                id: format!("{source_id}:1"),
                parent_block_id: None,
                block_type: "p".to_string(),
                text: "link removido".to_string(),
                position: 0.0,
            }],
            &[],
        )
        .unwrap();

        assert_eq!(list_backlinks(&conn, &target_id).unwrap(), Vec::new());
    }
}
