use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::time::Duration;

const OPENAI_EMBEDDINGS_URL: &str = "https://api.openai.com/v1/embeddings";
const EMBEDDING_MODEL: &str = "text-embedding-3-small";
const MAX_BATCH_SIZE: usize = 100; // OpenAI allows up to 2048, but we'll be conservative

#[derive(Serialize)]
struct EmbeddingRequest {
    input: Vec<String>,
    model: String,
}

#[derive(Deserialize)]
struct EmbeddingResponse {
    data: Vec<EmbeddingData>,
}

#[derive(Deserialize)]
struct EmbeddingData {
    embedding: Vec<f32>,
    index: usize,
}

pub struct EmbeddingClient {
    client: Client,
    api_key: String,
}

impl EmbeddingClient {
    pub fn new(api_key: String) -> Result<Self, String> {
        let client = Client::builder()
            .timeout(Duration::from_secs(60))
            .build()
            .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

        Ok(Self { client, api_key })
    }

    /// Generate embeddings for a single text
    pub async fn generate_embedding(&self, text: &str) -> Result<Vec<f32>, String> {
        let embeddings = self.generate_embeddings_batch(&[text.to_string()]).await?;
        embeddings
            .into_iter()
            .next()
            .ok_or_else(|| "No embedding returned".to_string())
    }

    /// Generate embeddings for a batch of texts
    pub async fn generate_embeddings_batch(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, String> {
        if texts.is_empty() {
            return Ok(vec![]);
        }

        // Split into batches if necessary
        let mut all_embeddings = Vec::new();

        for chunk in texts.chunks(MAX_BATCH_SIZE) {
            let request = EmbeddingRequest {
                input: chunk.to_vec(),
                model: EMBEDDING_MODEL.to_string(),
            };

            let response = self
                .client
                .post(OPENAI_EMBEDDINGS_URL)
                .header("Authorization", format!("Bearer {}", self.api_key))
                .header("Content-Type", "application/json")
                .json(&request)
                .send()
                .await
                .map_err(|e| format!("Failed to send request: {}", e))?;

            if !response.status().is_success() {
                let status = response.status();
                let error_text = response
                    .text()
                    .await
                    .unwrap_or_else(|_| "Unknown error".to_string());
                return Err(format!(
                    "OpenAI API error ({}): {}",
                    status, error_text
                ));
            }

            let embedding_response: EmbeddingResponse = response
                .json()
                .await
                .map_err(|e| format!("Failed to parse response: {}", e))?;

            // Sort by index to maintain order
            let mut indexed_embeddings: Vec<(usize, Vec<f32>)> = embedding_response
                .data
                .into_iter()
                .map(|d| (d.index, d.embedding))
                .collect();
            indexed_embeddings.sort_by_key(|(idx, _)| *idx);

            all_embeddings.extend(indexed_embeddings.into_iter().map(|(_, emb)| emb));
        }

        Ok(all_embeddings)
    }

    /// Generate embeddings with progress reporting
    pub async fn generate_embeddings_with_progress<F>(
        &self,
        texts: &[String],
        mut progress_callback: F,
    ) -> Result<Vec<Vec<f32>>, String>
    where
        F: FnMut(usize, usize),
    {
        let total = texts.len();
        let mut all_embeddings = Vec::new();

        for (batch_idx, chunk) in texts.chunks(MAX_BATCH_SIZE).enumerate() {
            let embeddings = self.generate_embeddings_batch(chunk).await?;
            all_embeddings.extend(embeddings);

            let processed = ((batch_idx + 1) * MAX_BATCH_SIZE).min(total);
            progress_callback(processed, total);
        }

        Ok(all_embeddings)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    #[ignore] // Requires API key
    async fn test_generate_embedding() {
        let api_key = std::env::var("OPENAI_API_KEY").expect("OPENAI_API_KEY not set");
        let client = EmbeddingClient::new(api_key).unwrap();

        let embedding = client
            .generate_embedding("Hello, world!")
            .await
            .unwrap();

        assert_eq!(embedding.len(), 1536); // text-embedding-3-small dimension
        assert!(embedding.iter().any(|&x| x != 0.0));
    }

    #[tokio::test]
    #[ignore] // Requires API key
    async fn test_generate_embeddings_batch() {
        let api_key = std::env::var("OPENAI_API_KEY").expect("OPENAI_API_KEY not set");
        let client = EmbeddingClient::new(api_key).unwrap();

        let texts = vec![
            "First text".to_string(),
            "Second text".to_string(),
            "Third text".to_string(),
        ];

        let embeddings = client.generate_embeddings_batch(&texts).await.unwrap();

        assert_eq!(embeddings.len(), 3);
        for embedding in embeddings {
            assert_eq!(embedding.len(), 1536);
        }
    }
}
