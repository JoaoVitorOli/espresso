pub mod blocks;
pub mod pages;
pub mod search;
pub mod tags;
pub mod workspaces;

use rusqlite::Connection;
use std::path::Path;
use std::sync::Mutex;

pub struct AppState {
    pub db: Mutex<Connection>,
}

const MIGRATIONS: &[(&str, &str)] = &[
    ("0001_init", include_str!("../../migrations/0001_init.sql")),
    ("0002_page_icon", include_str!("../../migrations/0002_page_icon.sql")),
    ("0003_page_banner", include_str!("../../migrations/0003_page_banner.sql")),
    ("0004_blocks_fts", include_str!("../../migrations/0004_blocks_fts.sql")),
    ("0005_sync_flags", include_str!("../../migrations/0005_sync_flags.sql")),
    ("0006_tombstones", include_str!("../../migrations/0006_tombstones.sql")),
];

fn run_migrations(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS _migrations (
            name TEXT PRIMARY KEY,
            applied_at TEXT NOT NULL DEFAULT (datetime('now'))
        );",
    )?;

    for (name, sql) in MIGRATIONS {
        let already_applied: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM _migrations WHERE name = ?1)",
            [name],
            |row| row.get(0),
        )?;

        if !already_applied {
            conn.execute_batch(sql)?;
            conn.execute("INSERT INTO _migrations (name) VALUES (?1)", [name])?;
        }
    }

    Ok(())
}

pub fn open_app_connection(path: &Path) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    conn.pragma_update(None, "foreign_keys", true)?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    run_migrations(&conn)?;
    Ok(conn)
}

#[cfg(test)]
pub fn open_test_connection() -> rusqlite::Result<Connection> {
    let conn = Connection::open_in_memory()?;
    conn.pragma_update(None, "foreign_keys", true)?;
    run_migrations(&conn)?;
    Ok(conn)
}
