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

/// Insert a chunk with its embedding
pub fn insert_chunk(
    db_path: &str,
    content: &str,
    file_path: &str,
    chunk_index: u32,
    embedding: Option<&[f32]>,
) -> Result<i64, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    // Convert embedding to bytes
    let embedding_bytes = embedding.map(embedding_to_bytes).unwrap_or_default();

    conn.execute(
        "INSERT OR REPLACE INTO chunks (content, file_path, chunk_index, embedding)
         VALUES (?1, ?2, ?3, ?4)",
        params![content, file_path, chunk_index, embedding_bytes],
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

/// Search for similar chunks using cosine similarity
pub fn search_similar_chunks(
    db_path: &str,
    query_embedding: &[f32],
    top_k: u32,
) -> Result<Vec<ChunkResult>, String> {
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare("SELECT id, content, file_path, chunk_index, embedding FROM chunks")
        .map_err(|e| e.to_string())?;

    let chunks = stmt
        .query_map([], |row| {
            let embedding_bytes: Vec<u8> = row.get(4)?;
            let embedding = bytes_to_embedding(&embedding_bytes);

            Ok((
                row.get::<_, String>(1)?, // content
                row.get::<_, String>(2)?, // file_path
                row.get::<_, u32>(3)?,    // chunk_index
                embedding,                // embedding
            ))
        })
        .map_err(|e| e.to_string())?;

    let mut results: Vec<(f32, ChunkResult)> = Vec::new();

    for chunk in chunks {
        let (content, file_path, chunk_index, embedding) = chunk.map_err(|e| e.to_string())?;
        if embedding.is_empty() || embedding.len() != query_embedding.len() {
            continue;
        }
        let similarity = cosine_similarity(query_embedding, &embedding);

        results.push((
            similarity,
            ChunkResult {
                content,
                file_path,
                chunk_index,
                similarity,
            },
        ));
    }

    // Sort by similarity (highest first)
    results.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());

    // Return top k results
    Ok(results
        .into_iter()
        .take(top_k as usize)
        .map(|(_, result)| result)
        .collect())
}

pub struct ChunkResult {
    pub content: String,
    pub file_path: String,
    pub chunk_index: u32,
    pub similarity: f32,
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

// Helper functions for embedding serialization

fn embedding_to_bytes(embedding: &[f32]) -> Vec<u8> {
    embedding.iter().flat_map(|&x| x.to_le_bytes()).collect()
}

fn bytes_to_embedding(bytes: &[u8]) -> Vec<f32> {
    bytes
        .chunks(4)
        .map(|chunk| {
            let arr: [u8; 4] = chunk.try_into().unwrap();
            f32::from_le_bytes(arr)
        })
        .collect()
}

// Cosine similarity calculation
fn cosine_similarity(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() {
        return 0.0;
    }

    let dot_product: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();

    if norm_a == 0.0 || norm_b == 0.0 {
        return 0.0;
    }

    dot_product / (norm_a * norm_b)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cosine_similarity() {
        let a = vec![1.0, 0.0, 0.0];
        let b = vec![1.0, 0.0, 0.0];
        assert!((cosine_similarity(&a, &b) - 1.0).abs() < 0.001);

        let c = vec![1.0, 0.0, 0.0];
        let d = vec![0.0, 1.0, 0.0];
        assert!((cosine_similarity(&c, &d) - 0.0).abs() < 0.001);
    }

    #[test]
    fn test_embedding_serialization() {
        let original = vec![1.0, 2.5, -3.7, 0.0];
        let bytes = embedding_to_bytes(&original);
        let restored = bytes_to_embedding(&bytes);

        for (o, r) in original.iter().zip(restored.iter()) {
            assert!((o - r).abs() < 0.001);
        }
    }
}
