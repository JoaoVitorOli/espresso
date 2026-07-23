use rusqlite::{params, Connection};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SyncTable {
    Pages,
    Workspaces,
}

impl SyncTable {
    fn name(self) -> &'static str {
        match self {
            SyncTable::Pages => "pages",
            SyncTable::Workspaces => "workspaces",
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct DirtyRecord {
    pub id: String,
    pub updated_at: String,
    pub last_synced_at: Option<String>,
}

pub fn list_dirty(conn: &Connection, table: SyncTable) -> rusqlite::Result<Vec<DirtyRecord>> {
    let sql = format!(
        "SELECT id, updated_at, last_synced_at FROM {} WHERE dirty = 1 ORDER BY updated_at",
        table.name()
    );
    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map([], |row| {
        Ok(DirtyRecord {
            id: row.get(0)?,
            updated_at: row.get(1)?,
            last_synced_at: row.get(2)?,
        })
    })?;
    rows.collect()
}

#[derive(Debug, Clone, PartialEq)]
pub struct SyncStateRecord {
    pub id: String,
    pub updated_at: String,
    pub dirty: bool,
    pub last_synced_at: Option<String>,
}

pub fn list_all(conn: &Connection, table: SyncTable) -> rusqlite::Result<Vec<SyncStateRecord>> {
    let sql = format!(
        "SELECT id, updated_at, dirty, last_synced_at FROM {} ORDER BY updated_at",
        table.name()
    );
    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map([], |row| {
        Ok(SyncStateRecord {
            id: row.get(0)?,
            updated_at: row.get(1)?,
            dirty: row.get::<_, i64>(2)? != 0,
            last_synced_at: row.get(3)?,
        })
    })?;
    rows.collect()
}

pub fn mark_synced(conn: &Connection, table: SyncTable, id: &str, synced_at: &str) -> rusqlite::Result<bool> {
    let sql = format!("UPDATE {} SET dirty = 0, last_synced_at = ?2 WHERE id = ?1", table.name());
    let changed = conn.execute(&sql, params![id, synced_at])?;
    Ok(changed > 0)
}

pub fn list_deleted(conn: &Connection, table: SyncTable) -> rusqlite::Result<Vec<String>> {
    let mut stmt = conn.prepare("SELECT record_id FROM deleted_records WHERE table_name = ?1 ORDER BY record_id")?;
    let rows = stmt.query_map(params![table.name()], |row| row.get(0))?;
    rows.collect()
}

pub fn clear_deleted(conn: &Connection, table: SyncTable, id: &str) -> rusqlite::Result<()> {
    conn.execute(
        "DELETE FROM deleted_records WHERE table_name = ?1 AND record_id = ?2",
        params![table.name(), id],
    )?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_test_connection;
    use crate::db::pages::{create_page, update_page};
    use crate::db::workspaces::{create_workspace, update_workspace};

    #[test]
    fn new_page_is_dirty_by_default() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        let dirty = list_dirty(&conn, SyncTable::Pages).unwrap();

        assert_eq!(dirty.len(), 1);
        assert_eq!(dirty[0].id, page.id);
        assert_eq!(dirty[0].last_synced_at, None);
    }

    #[test]
    fn new_workspace_is_dirty_by_default() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let dirty = list_dirty(&conn, SyncTable::Workspaces).unwrap();

        assert_eq!(dirty.len(), 1);
        assert_eq!(dirty[0].id, workspace.id);
    }

    #[test]
    fn mark_synced_clears_dirty_flag_and_records_timestamp() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();

        let marked = mark_synced(&conn, SyncTable::Pages, &page.id, "2026-01-01T00:00:00Z").unwrap();

        assert!(marked);
        assert!(list_dirty(&conn, SyncTable::Pages).unwrap().is_empty());
    }

    #[test]
    fn mark_synced_returns_false_for_unknown_id() {
        let conn = open_test_connection().unwrap();

        let marked = mark_synced(&conn, SyncTable::Pages, "missing", "2026-01-01T00:00:00Z").unwrap();

        assert!(!marked);
    }

    #[test]
    fn updating_a_synced_page_marks_it_dirty_again() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        mark_synced(&conn, SyncTable::Pages, &page.id, "2026-01-01T00:00:00Z").unwrap();

        update_page(&conn, &page.id, Some("Novo título"), None).unwrap();

        let dirty = list_dirty(&conn, SyncTable::Pages).unwrap();
        assert_eq!(dirty.len(), 1);
        assert_eq!(dirty[0].id, page.id);
    }

    #[test]
    fn updating_a_synced_workspace_marks_it_dirty_again() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        mark_synced(&conn, SyncTable::Workspaces, &workspace.id, "2026-01-01T00:00:00Z").unwrap();

        update_workspace(&conn, &workspace.id, Some("Novo nome")).unwrap();

        let dirty = list_dirty(&conn, SyncTable::Workspaces).unwrap();
        assert_eq!(dirty.len(), 1);
        assert_eq!(dirty[0].id, workspace.id);
    }

    #[test]
    fn list_all_includes_clean_and_dirty_records() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        mark_synced(&conn, SyncTable::Pages, &page.id, "2026-01-01T00:00:00Z").unwrap();

        let all = list_all(&conn, SyncTable::Pages).unwrap();

        assert_eq!(all.len(), 1);
        assert_eq!(all[0].id, page.id);
        assert!(!all[0].dirty);
        assert_eq!(all[0].last_synced_at, Some("2026-01-01T00:00:00Z".to_string()));
    }

    #[test]
    fn list_all_reflects_dirty_records_too() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();

        let all = list_all(&conn, SyncTable::Workspaces).unwrap();

        assert_eq!(all.len(), 1);
        assert_eq!(all[0].id, workspace.id);
        assert!(all[0].dirty);
        assert_eq!(all[0].last_synced_at, None);
    }

    #[test]
    fn list_deleted_returns_ids_of_deleted_pages() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        crate::db::pages::delete_page(&conn, &page.id).unwrap();

        let deleted = list_deleted(&conn, SyncTable::Pages).unwrap();

        assert_eq!(deleted, vec![page.id]);
    }

    #[test]
    fn list_deleted_is_empty_when_nothing_was_deleted() {
        let conn = open_test_connection().unwrap();

        assert!(list_deleted(&conn, SyncTable::Pages).unwrap().is_empty());
    }

    #[test]
    fn clear_deleted_removes_the_tombstone() {
        let conn = open_test_connection().unwrap();
        let workspace = create_workspace(&conn, "Workspace").unwrap();
        let page = create_page(&conn, &workspace.id, "Página").unwrap();
        crate::db::pages::delete_page(&conn, &page.id).unwrap();

        clear_deleted(&conn, SyncTable::Pages, &page.id).unwrap();

        assert!(list_deleted(&conn, SyncTable::Pages).unwrap().is_empty());
    }
}
