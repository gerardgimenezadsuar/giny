mod chunker;
mod database;
mod indexer;
mod retriever;
mod search_index;

use napi::bindgen_prelude::*;
use napi_derive::napi;
use std::any::Any;
use std::panic::{catch_unwind, AssertUnwindSafe};

#[napi]
pub struct RagEngine {
    db_path: String,
}

#[napi]
impl RagEngine {
    #[napi(constructor)]
    pub fn new(db_path: String) -> Result<Self> {
        Ok(Self { db_path })
    }

    /// Initialize the search database
    #[napi]
    pub fn initialize(&self) -> Result<()> {
        database::initialize_db(&self.db_path)
            .map_err(|e| Error::from_reason(format!("Failed to initialize database: {}", e)))
    }

    /// Index a folder and populate the BM25 search index (API key currently ignored)
    #[napi(ts_return_type = "Promise<IndexResult>")]
    pub fn index_folder(&self, folder_path: String, api_key: String) -> AsyncTask<IndexFolderTask> {
        AsyncTask::new(IndexFolderTask {
            db_path: self.db_path.clone(),
            folder_path,
            api_key,
        })
    }

    /// Search for relevant chunks using BM25 (API key currently ignored)
    #[napi(ts_return_type = "Promise<SearchResult[]>")]
    pub fn search(
        &self,
        query: String,
        api_key: String,
        top_k: Option<u32>,
    ) -> AsyncTask<SearchTask> {
        AsyncTask::new(SearchTask {
            db_path: self.db_path.clone(),
            query,
            api_key,
            top_k: top_k.unwrap_or(5),
        })
    }

    /// Get statistics about indexed content
    #[napi]
    pub fn get_stats(&self) -> Result<Stats> {
        let stats = database::get_stats(&self.db_path)
            .map_err(|e| Error::from_reason(format!("Failed to get stats: {}", e)))?;

        Ok(Stats {
            total_chunks: stats.total_chunks,
            total_files: stats.total_files,
            indexed_folders: stats.indexed_folders,
        })
    }

    /// List indexed files
    #[napi(ts_return_type = "Promise<string[]>")]
    pub fn list_files(&self) -> AsyncTask<ListFilesTask> {
        AsyncTask::new(ListFilesTask { db_path: self.db_path.clone() })
    }

    /// Clear all indexed data
    #[napi]
    pub fn clear(&self) -> Result<()> {
        database::clear_db(&self.db_path)
            .map_err(|e| Error::from_reason(format!("Failed to clear database: {}", e)))
    }

    /// Delete a single file from the index
    #[napi]
    pub fn delete_file(&self, file_path: String) -> Result<()> {
        database::delete_file(&self.db_path, &file_path)
            .map_err(|e| Error::from_reason(format!("Failed to delete file: {}", e)))
    }
}

pub struct IndexFolderTask {
    db_path: String,
    folder_path: String,
    api_key: String,
}

#[napi]
impl Task for IndexFolderTask {
    type Output = IndexResult;
    type JsValue = IndexResult;

    fn compute(&mut self) -> Result<Self::Output> {
        let result = catch_unwind(AssertUnwindSafe(|| {
            let runtime = tokio::runtime::Runtime::new()
                .map_err(|e| Error::from_reason(format!("Failed to create runtime: {}", e)))?;

            runtime.block_on(async {
                let result =
                    indexer::index_folder(&self.db_path, &self.folder_path, &self.api_key, None)
                        .await
                        .map_err(|e| {
                            Error::from_reason(format!("Failed to index folder: {}", e))
                        })?;

                Ok(IndexResult {
                    total_files: result.total_files,
                    total_chunks: result.total_chunks,
                    failed_files: result.failed_files,
                })
            })
        }));

        match result {
            Ok(inner) => inner,
            Err(panic) => {
                let message = format_panic_reason(panic);
                eprintln!("[RAG] Panic while indexing: {}", message);
                Err(Error::from_reason(format!(
                    "RAG indexing failed due to internal panic: {}",
                    message
                )))
            }
        }
    }

    fn resolve(&mut self, _env: Env, output: Self::Output) -> Result<Self::JsValue> {
        Ok(output)
    }
}

pub struct SearchTask {
    db_path: String,
    query: String,
    api_key: String,
    top_k: u32,
}

#[napi]
impl Task for SearchTask {
    type Output = Vec<SearchResult>;
    type JsValue = Vec<SearchResult>;

    fn compute(&mut self) -> Result<Self::Output> {
        let result = catch_unwind(AssertUnwindSafe(|| {
            let runtime = tokio::runtime::Runtime::new()
                .map_err(|e| Error::from_reason(format!("Failed to create runtime: {}", e)))?;

            runtime.block_on(async {
                let results =
                    retriever::search(&self.db_path, &self.query, &self.api_key, self.top_k)
                        .await
                        .map_err(|e| Error::from_reason(format!("Failed to search: {}", e)))?;

                Ok(results
                    .into_iter()
                    .map(|r| SearchResult {
                        content: r.content,
                        file_path: r.file_path,
                        chunk_index: r.chunk_index,
                        similarity: r.similarity as f64,
                    })
                    .collect())
            })
        }));

        match result {
            Ok(inner) => inner,
            Err(panic) => {
                let message = format_panic_reason(panic);
                eprintln!("[RAG] Panic while searching: {}", message);
                Err(Error::from_reason(format!(
                    "RAG search failed due to internal panic: {}",
                    message
                )))
            }
        }
    }

    fn resolve(&mut self, _env: Env, output: Self::Output) -> Result<Self::JsValue> {
        Ok(output)
    }
}

pub struct ListFilesTask {
    db_path: String,
}

#[napi]
impl Task for ListFilesTask {
    type Output = Vec<String>;
    type JsValue = Vec<String>;

    fn compute(&mut self) -> Result<Self::Output> {
        let result = catch_unwind(AssertUnwindSafe(|| {
            database::list_files(&self.db_path)
                .map_err(|e| Error::from_reason(format!("Failed to list files: {}", e)))
        }));

        match result {
            Ok(inner) => inner,
            Err(panic) => {
                let message = format_panic_reason(panic);
                eprintln!("[RAG] Panic while listing files: {}", message);
                Err(Error::from_reason(format!(
                    "RAG list files failed due to internal panic: {}",
                    message
                )))
            }
        }
    }

    fn resolve(&mut self, _env: Env, output: Self::Output) -> Result<Self::JsValue> {
        Ok(output)
    }
}

#[napi(object)]
pub struct IndexResult {
    pub total_files: u32,
    pub total_chunks: u32,
    pub failed_files: Vec<String>,
}

#[napi(object)]
pub struct SearchResult {
    pub content: String,
    pub file_path: String,
    pub chunk_index: u32,
    pub similarity: f64,
}

#[napi(object)]
pub struct Stats {
    pub total_chunks: u32,
    pub total_files: u32,
    pub indexed_folders: Vec<String>,
}

fn format_panic_reason(panic: Box<dyn Any + Send>) -> String {
    if let Some(msg) = panic.downcast_ref::<&str>() {
        msg.to_string()
    } else if let Some(msg) = panic.downcast_ref::<String>() {
        msg.clone()
    } else {
        "unknown panic".to_string()
    }
}
