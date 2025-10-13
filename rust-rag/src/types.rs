// Common types used across the RAG system

pub struct EmbeddingVector(pub Vec<f32>);

impl EmbeddingVector {
    pub fn dimension(&self) -> usize {
        self.0.len()
    }

    pub fn as_slice(&self) -> &[f32] {
        &self.0
    }
}

#[derive(Debug, Clone)]
pub struct FileMetadata {
    pub path: String,
    pub size: u64,
    pub last_modified: Option<std::time::SystemTime>,
}

#[derive(Debug, Clone)]
pub struct ChunkMetadata {
    pub file_path: String,
    pub chunk_index: u32,
    pub start_char: usize,
    pub end_char: usize,
}
