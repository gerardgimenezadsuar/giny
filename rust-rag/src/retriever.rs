use crate::search_index::bm25_search;
use std::time::Instant;

pub struct SearchResult {
    pub content: String,
    pub file_path: String,
    pub chunk_index: u32,
    pub similarity: f32,
}

/// Search for relevant chunks based on a query
pub async fn search(
    db_path: &str,
    query: &str,
    _api_key: &str,
    top_k: u32,
) -> Result<Vec<SearchResult>, String> {
    let start = Instant::now();
    let bm25_results = bm25_search(db_path, query, top_k as usize)?;
    let elapsed = start.elapsed();

    println!(
        "[RAG] Search completed in {}ms using BM25 with {} result(s)",
        elapsed.as_millis(),
        bm25_results.len()
    );

    if bm25_results.is_empty() {
        println!("[RAG] BM25 returned no matches. Semantic search is currently disabled.");
    }

    Ok(bm25_results
        .into_iter()
        .map(|hit| SearchResult {
            content: hit.content,
            file_path: hit.file_path,
            chunk_index: hit.chunk_index,
            similarity: hit.score,
        })
        .collect())
}

/// Format search results as context for RAG
#[allow(dead_code)]
pub fn format_context_for_rag(results: &[SearchResult]) -> String {
    if results.is_empty() {
        return String::new();
    }

    let mut context = String::from("Relevant context from indexed documents:\n\n");

    for (idx, result) in results.iter().enumerate() {
        context.push_str(&format!(
            "[Document {}: {} (score: {:.2})]\n{}\n\n",
            idx + 1,
            result.file_path,
            result.similarity,
            result.content
        ));
    }

    context
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_format_context_empty() {
        let results: Vec<SearchResult> = vec![];
        let context = format_context_for_rag(&results);
        assert_eq!(context, "");
    }

    #[test]
    fn test_format_context_with_results() {
        let results = vec![
            SearchResult {
                content: "This is a test".to_string(),
                file_path: "/path/to/file.txt".to_string(),
                chunk_index: 0,
                similarity: 0.95,
            },
            SearchResult {
                content: "Another chunk".to_string(),
                file_path: "/path/to/file2.txt".to_string(),
                chunk_index: 1,
                similarity: 0.85,
            },
        ];

        let context = format_context_for_rag(&results);
        assert!(context.contains("Relevant context"));
        assert!(context.contains("file.txt"));
        assert!(context.contains("This is a test"));
        assert!(context.contains("0.95"));
    }
}
