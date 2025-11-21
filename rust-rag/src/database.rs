use rusqlite::{params, Connection};

use crate::search_index;

/// Initialize the database with required tables
pub fn initialize_db(db_path: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    // Create chunks table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS chunks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            file_path TEXT NOT NULL,
            chunk_index INTEGER NOT NULL,
            embedding BLOB NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(file_path, chunk_index)
        )",
        [],
    )
    .map_err(|e| e.to_string())?;

    // Create files table to track indexed files
    conn.execute(
        "CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_path TEXT UNIQUE NOT NULL,
            folder_path TEXT NOT NULL,
            last_indexed DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    )
    .map_err(|e| e.to_string())?;

    // Create folders table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS folders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            folder_path TEXT UNIQUE NOT NULL,
            indexed_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    )
    .map_err(|e| e.to_string())?;

    // Create indexes for faster queries
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_file_path ON chunks(file_path)",
        [],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// Insert a chunk. The embedding column is kept but left empty while semantic search is disabled.
pub fn insert_chunk(
    db_path: &str,
    content: &str,
    file_path: &str,
    chunk_index: u32,
) -> Result<i64, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT OR REPLACE INTO chunks (content, file_path, chunk_index, embedding)
         VALUES (?1, ?2, ?3, ?4)",
        params![content, file_path, chunk_index, Vec::<u8>::new()],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn.last_insert_rowid())
}

/// Mark a file as indexed
pub fn mark_file_indexed(db_path: &str, file_path: &str, folder_path: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT OR REPLACE INTO files (file_path, folder_path, last_indexed)
         VALUES (?1, ?2, CURRENT_TIMESTAMP)",
        params![file_path, folder_path],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// Mark a folder as indexed
pub fn mark_folder_indexed(db_path: &str, folder_path: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT OR REPLACE INTO folders (folder_path, indexed_at)
         VALUES (?1, CURRENT_TIMESTAMP)",
        params![folder_path],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

pub struct DbStats {
    pub total_chunks: u32,
    pub total_files: u32,
    pub indexed_folders: Vec<String>,
}

/// Get database statistics
pub fn get_stats(db_path: &str) -> Result<DbStats, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    let total_chunks: u32 = conn
        .query_row("SELECT COUNT(*) FROM chunks", [], |row| row.get(0))
        .unwrap_or(0);

    let total_files: u32 = conn
        .query_row("SELECT COUNT(*) FROM files", [], |row| row.get(0))
        .unwrap_or(0);

    let mut stmt = conn
        .prepare("SELECT folder_path FROM folders ORDER BY indexed_at DESC")
        .map_err(|e| e.to_string())?;

    let folders = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<String>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(DbStats {
        total_chunks,
        total_files,
        indexed_folders: folders,
    })
}

/// List all indexed files ordered by most recent indexing time
pub fn list_files(db_path: &str) -> Result<Vec<String>, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT file_path FROM files ORDER BY last_indexed DESC")
        .map_err(|e| e.to_string())?;

    let files = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<String>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(files)
}

/// Clear all data from the database
pub fn clear_db(db_path: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    conn.execute("DELETE FROM chunks", [])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM files", [])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM folders", [])
        .map_err(|e| e.to_string())?;

    if let Err(e) = search_index::clear_index(db_path) {
        eprintln!("[RAG] Warning: failed to clear search index: {}", e);
    }

    Ok(())
}

/// Delete a single file
pub fn delete_file(db_path: &str, file_path: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    // remove chunks for this file
    conn.execute(
        "DELETE FROM chunks WHERE file_path = ?1",
        params![file_path],
    )
    .map_err(|e| e.to_string())?;

    conn.execute(
        "DELETE FROM files WHERE file_path = ?1",
        params![file_path],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}
