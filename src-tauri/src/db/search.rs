use rusqlite::{params, Connection};
use serde::Serialize;
use std::collections::HashSet;

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PageSearchResult {
    pub page_id: String,
    pub title: String,
    pub title_match: bool,
    pub snippet: Option<String>,
}

fn fts_match_query(trimmed: &str) -> String {
    trimmed
        .split_whitespace()
        .map(|token| format!("\"{}\"*", token.replace('"', "\"\"")))
        .collect::<Vec<_>>()
        .join(" ")
}

pub fn search_pages(conn: &Connection, query: &str) -> rusqlite::Result<Vec<PageSearchResult>> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }

    let mut results = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();

    let like_pattern = format!("%{}%", trimmed.replace(['%', '_'], ""));
    let mut title_stmt = conn.prepare(
        "SELECT id, title FROM pages WHERE title LIKE ?1 ESCAPE '\\' COLLATE NOCASE ORDER BY title",
    )?;
    let title_rows =
        title_stmt.query_map(params![like_pattern], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })?;
    for row in title_rows {
        let (page_id, title) = row?;
        if seen.insert(page_id.clone()) {
            results.push(PageSearchResult {
                page_id,
                title,
                title_match: true,
                snippet: None,
            });
        }
    }

    let fts_query = fts_match_query(trimmed);
    let mut fts_stmt = conn.prepare(
        "SELECT blocks_fts.page_id, pages.title, snippet(blocks_fts, 1, '', '', '…', 12)
         FROM blocks_fts
         JOIN pages ON pages.id = blocks_fts.page_id
         WHERE blocks_fts MATCH ?1
         ORDER BY rank",
    )?;
    let fts_rows = fts_stmt.query_map(params![fts_query], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
        ))
    })?;
    for row in fts_rows {
        let (page_id, title, snippet) = row?;
        if seen.insert(page_id.clone()) {
            results.push(PageSearchResult {
                page_id,
                title,
                title_match: false,
                snippet: Some(snippet),
            });
        }
    }

    Ok(results)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::blocks::{sync_page_blocks, BlockInput};
    use crate::db::open_test_connection;
    use crate::db::pages::create_page;
    use crate::db::workspaces::create_workspace;

    fn create_page_with_content(conn: &Connection, workspace_id: &str, title: &str, text: &str) -> String {
        let page = create_page(conn, workspace_id, title).unwrap();
        sync_page_blocks(
            conn,
            &page.id,
            &[BlockInput {
                id: format!("{}:0", page.id),
                parent_block_id: None,
                block_type: "p".to_string(),
                text: text.to_string(),
                position: 0.0,
            }],
            &[],
        )
        .unwrap();
        page.id
    }

    #[test]
    fn returns_empty_for_blank_query() {
        let conn = open_test_connection().unwrap();

        assert_eq!(search_pages(&conn, "   ").unwrap(), Vec::new());
    }

    #[test]
    fn matches_by_title_case_insensitively() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page_id = create_page_with_content(&conn, &workspace.id, "Receita de Café", "");

        let results = search_pages(&conn, "café").unwrap();

        assert_eq!(results.len(), 1);
        assert_eq!(results[0].page_id, page_id);
        assert!(results[0].title_match);
    }

    #[test]
    fn matches_by_block_content_via_fts() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page_id = create_page_with_content(
            &conn,
            &workspace.id,
            "Notas soltas",
            "o espresso precisa de uma moagem fina",
        );

        let results = search_pages(&conn, "moagem").unwrap();

        assert_eq!(results.len(), 1);
        assert_eq!(results[0].page_id, page_id);
        assert!(!results[0].title_match);
        assert!(results[0].snippet.is_some());
    }

    #[test]
    fn matches_multiple_tokens_regardless_of_order() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page_id = create_page_with_content(
            &conn,
            &workspace.id,
            "Notas",
            "moagem fina para espresso",
        );

        let results = search_pages(&conn, "espresso moagem").unwrap();

        assert_eq!(results.len(), 1);
        assert_eq!(results[0].page_id, page_id);
    }

    #[test]
    fn deduplicates_page_matched_by_both_title_and_content() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        create_page_with_content(&conn, &workspace.id, "Café", "gosto muito de café");

        let results = search_pages(&conn, "café").unwrap();

        assert_eq!(results.len(), 1);
        assert!(results[0].title_match);
    }

    #[test]
    fn returns_no_results_when_nothing_matches() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        create_page_with_content(&conn, &workspace.id, "Título", "conteúdo");

        assert_eq!(search_pages(&conn, "inexistente").unwrap(), Vec::new());
    }
}
