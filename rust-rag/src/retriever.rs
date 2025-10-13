use crate::database::search_similar_chunks;
use crate::embeddings::EmbeddingClient;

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
    api_key: &str,
    top_k: u32,
) -> Result<Vec<SearchResult>, String> {
    // Generate embedding for the query
    let embedding_client = EmbeddingClient::new(api_key.to_string())?;
    let query_embedding = embedding_client.generate_embedding(query).await?;

    // Search for similar chunks
    let chunks = search_similar_chunks(db_path, &query_embedding, top_k)?;

    // Convert to search results
    let results = chunks
        .into_iter()
        .map(|chunk| SearchResult {
            content: chunk.content,
            file_path: chunk.file_path,
            chunk_index: chunk.chunk_index,
            similarity: chunk.similarity,
        })
        .collect();

    Ok(results)
}

/// Format search results as context for RAG
pub fn format_context_for_rag(results: &[SearchResult]) -> String {
    if results.is_empty() {
        return String::new();
    }

    let mut context = String::from("Relevant context from indexed documents:\n\n");

    for (idx, result) in results.iter().enumerate() {
        context.push_str(&format!(
            "[Document {}: {} (similarity: {:.2})]\n{}\n\n",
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
