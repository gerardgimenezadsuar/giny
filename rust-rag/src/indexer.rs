use crate::chunker::{chunk_text, extract_text_from_file, ChunkerConfig};
use crate::database::{insert_chunk, mark_file_indexed, mark_folder_indexed};
use crate::search_index::SearchIndexer;
use std::fs;
use std::path::Path;
use walkdir::WalkDir;

pub struct IndexingResult {
    pub total_files: u32,
    pub total_chunks: u32,
    pub failed_files: Vec<String>,
}

/// Index all files in a folder
pub async fn index_folder(
    db_path: &str,
    folder_path: &str,
    api_key: &str,
    _progress_callback: Option<()>,
) -> Result<IndexingResult, String> {
    let folder_path = Path::new(folder_path);

    if !folder_path.exists() {
        return Err(format!("Folder does not exist: {:?}", folder_path));
    }

    if !folder_path.is_dir() {
        return Err(format!("Path is not a directory: {:?}", folder_path));
    }

    if !api_key.trim().is_empty() {
        println!("[RAG] Semantic embeddings are temporarily disabled; ignoring provided API key.");
    }

    let chunker_config = ChunkerConfig::default();
    let mut search_indexer = SearchIndexer::new(db_path)?;

    let mut total_files = 0u32;
    let mut total_chunks = 0u32;
    let mut failed_files = Vec::new();

    // Collect all files first
    let files: Vec<_> = WalkDir::new(folder_path)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .filter(|e| !should_ignore_file(e.path()))
        .collect();

    println!(
        "[RAG] Found {} files to index in {:?}",
        files.len(),
        folder_path
    );

    for (file_idx, entry) in files.iter().enumerate() {
        let file_path = entry.path();
        let file_path_str = file_path.to_string_lossy().to_string();

        println!(
            "[RAG] [{}/{}] Processing: {}",
            file_idx + 1,
            files.len(),
            file_path_str
        );

        match process_file(&mut search_indexer, db_path, file_path, &chunker_config).await {
            Ok(chunk_count) => {
                total_files += 1;
                total_chunks += chunk_count;
                println!("[RAG]   ✓ Created {} chunks", chunk_count);

                if let Err(e) =
                    mark_file_indexed(db_path, &file_path_str, &folder_path.to_string_lossy())
                {
                    eprintln!("[RAG]   ⚠ Warning: Failed to mark file as indexed: {}", e);
                }
            }
            Err(e) => {
                eprintln!("[RAG]   ✗ Error processing {}: {}", file_path_str, e);
                failed_files.push(file_path_str);
            }
        }
    }

    search_indexer.commit()?;

    println!(
        "[RAG] Indexing complete: {} files, {} chunks",
        total_files, total_chunks
    );

    // Mark folder as indexed
    mark_folder_indexed(db_path, &folder_path.to_string_lossy())?;

    Ok(IndexingResult {
        total_files,
        total_chunks,
        failed_files,
    })
}

/// Process a single file
async fn process_file(
    search_indexer: &mut SearchIndexer,
    db_path: &str,
    file_path: &Path,
    chunker_config: &ChunkerConfig,
) -> Result<u32, String> {
    // Read file content
    let content = fs::read(file_path).map_err(|e| format!("Failed to read file: {}", e))?;

    let file_path_str = file_path.to_string_lossy().to_string();

    // Extract text based on file type
    let text = extract_text_from_file(&file_path_str, &content)?;

    // Skip empty files
    if text.trim().is_empty() {
        return Ok(0);
    }

    // Chunk the text
    let chunks = chunk_text(&text, chunker_config);

    if chunks.is_empty() {
        return Ok(0);
    }

    // Remove existing index entries for this file before adding updated chunks
    search_indexer.remove_file_documents(&file_path_str);

    for chunk in &chunks {
        insert_chunk(
            db_path,
            &chunk.content,
            &file_path_str,
            chunk.index as u32,
            None,
        )?;

        search_indexer.add_chunk(&file_path_str, chunk.index as u32, &chunk.content)?;
    }

    Ok(chunks.len() as u32)
}

/// Check if a file should be ignored
fn should_ignore_file(path: &Path) -> bool {
    let path_str = path.to_string_lossy().to_lowercase();

    // Ignore hidden files and directories
    if let Some(file_name) = path.file_name() {
        if file_name.to_string_lossy().starts_with('.') {
            return true;
        }
    }

    // Ignore common directories to skip
    let ignore_dirs = [
        "node_modules",
        ".git",
        ".svn",
        "target",
        "build",
        "dist",
        "__pycache__",
        ".venv",
        "venv",
        ".idea",
        ".vscode",
    ];

    for ignore_dir in &ignore_dirs {
        if path_str.contains(ignore_dir) {
            return true;
        }
    }

    // Ignore binary and media files
    if let Some(ext) = path.extension() {
        let ext_str = ext.to_string_lossy().to_lowercase();
        let ignore_extensions = [
            "exe", "dll", "so", "dylib", "bin", "dat", "db", "sqlite", "jpg", "jpeg", "png", "gif",
            "bmp", "ico", "svg", "mp3", "mp4", "wav", "avi", "mov", "zip", "tar", "gz", "rar",
            "7z", "woff", "woff2", "ttf", "eot", "lock",
        ];

        if ignore_extensions.contains(&ext_str.as_ref()) {
            return true;
        }
    }

    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_should_ignore_file() {
        assert!(should_ignore_file(Path::new(
            "node_modules/package/index.js"
        )));
        assert!(should_ignore_file(Path::new(".git/config")));
        assert!(should_ignore_file(Path::new("image.png")));
        assert!(should_ignore_file(Path::new(".hidden")));
        assert!(!should_ignore_file(Path::new("src/main.rs")));
        assert!(!should_ignore_file(Path::new("README.md")));
    }
}
