use std::fs;
use std::path::{Path, PathBuf};

use tantivy::collector::TopDocs;
use tantivy::directory::MmapDirectory;
use tantivy::query::QueryParser;
use tantivy::schema::{OwnedValue, Schema, TantivyDocument, STORED, STRING, TEXT};
use tantivy::{doc, Index, IndexWriter, Term};

const INDEX_SUFFIX: &str = "_bm25_index";

fn schema_definition() -> Schema {
    let mut schema_builder = Schema::builder();

    schema_builder.add_text_field("content", TEXT | STORED);
    schema_builder.add_text_field("file_path", STRING | STORED);
    schema_builder.add_u64_field("chunk_index", STORED);

    schema_builder.build()
}

fn index_directory_for_db(db_path: &str) -> PathBuf {
    let db_path = Path::new(db_path);

    let parent = db_path
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("."));

    let stem = db_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("rag_db");

    parent.join(format!("{stem}{INDEX_SUFFIX}"))
}

pub struct SearchIndexer {
    writer: IndexWriter,
    content_field: tantivy::schema::Field,
    file_path_field: tantivy::schema::Field,
    chunk_index_field: tantivy::schema::Field,
}

impl SearchIndexer {
    pub fn new(db_path: &str) -> Result<Self, String> {
        let index_dir = index_directory_for_db(db_path);

        if !index_dir.exists() {
            fs::create_dir_all(&index_dir)
                .map_err(|e| format!("Failed to create index directory: {e}"))?;
        }

        let directory = MmapDirectory::open(&index_dir)
            .map_err(|e| format!("Failed to open index directory: {e}"))?;

        let schema = schema_definition();
        let index = Index::open_or_create(directory, schema.clone())
            .map_err(|e| format!("Failed to open or create search index: {e}"))?;

        let writer = index
            .writer(50_000_000)
            .map_err(|e| format!("Failed to create index writer: {e}"))?;

        let content_field = schema
            .get_field("content")
            .map_err(|_| "Missing content field in schema".to_string())?;
        let file_path_field = schema
            .get_field("file_path")
            .map_err(|_| "Missing file_path field in schema".to_string())?;
        let chunk_index_field = schema
            .get_field("chunk_index")
            .map_err(|_| "Missing chunk_index field in schema".to_string())?;

        Ok(Self {
            writer,
            content_field,
            file_path_field,
            chunk_index_field,
        })
    }

    pub fn remove_file_documents(&mut self, file_path: &str) {
        let term = Term::from_field_text(self.file_path_field, file_path);
        self.writer.delete_term(term);
    }

    pub fn add_chunk(
        &mut self,
        file_path: &str,
        chunk_index: u32,
        content: &str,
    ) -> Result<(), String> {
        if content.trim().is_empty() {
            return Ok(());
        }

        let document = doc! {
            self.content_field => content,
            self.file_path_field => file_path,
            self.chunk_index_field => chunk_index as u64,
        };

        self.writer
            .add_document(document)
            .map(|_| ())
            .map_err(|e| format!("Failed to add document to search index: {e}"))
    }

    pub fn commit(&mut self) -> Result<(), String> {
        self.writer
            .commit()
            .map_err(|e| format!("Failed to commit search index: {e}"))?;
        Ok(())
    }
}

pub struct Bm25Hit {
    pub content: String,
    pub file_path: String,
    pub chunk_index: u32,
    pub score: f32,
}

pub fn bm25_search(db_path: &str, query: &str, top_k: usize) -> Result<Vec<Bm25Hit>, String> {
    let index_dir = index_directory_for_db(db_path);

    if !index_dir.exists() {
        return Ok(Vec::new());
    }

    let directory = MmapDirectory::open(&index_dir)
        .map_err(|e| format!("Failed to open index directory: {e}"))?;
    let index = Index::open(directory).map_err(|e| format!("Failed to open search index: {e}"))?;

    let schema = index.schema();
    let content_field = schema
        .get_field("content")
        .map_err(|_| "Missing content field in schema".to_string())?;
    let file_path_field = schema
        .get_field("file_path")
        .map_err(|_| "Missing file_path field in schema".to_string())?;
    let chunk_index_field = schema
        .get_field("chunk_index")
        .map_err(|_| "Missing chunk_index field in schema".to_string())?;

    let reader = index
        .reader()
        .map_err(|e| format!("Failed to create index reader: {e}"))?;
    reader
        .reload()
        .map_err(|e| format!("Failed to reload index reader: {e}"))?;
    let searcher = reader.searcher();

    let query_parser = QueryParser::for_index(&index, vec![content_field]);
    let query = query_parser
        .parse_query(query)
        .map_err(|e| format!("Failed to parse query: {e}"))?;

    let top_docs = searcher
        .search(&query, &TopDocs::with_limit(top_k))
        .map_err(|e| format!("Failed to execute search: {e}"))?;

    let mut results = Vec::new();

    for (score, doc_address) in top_docs {
        let retrieved_doc = searcher
            .doc::<TantivyDocument>(doc_address)
            .map_err(|e| format!("Failed to load document: {e}"))?;

        let content = retrieved_doc
            .get_first(content_field)
            .and_then(value_to_string)
            .unwrap_or_default();

        let file_path = retrieved_doc
            .get_first(file_path_field)
            .and_then(value_to_string)
            .unwrap_or_default();

        let chunk_index = retrieved_doc
            .get_first(chunk_index_field)
            .and_then(|v| match v {
                OwnedValue::U64(num) => Some(*num as u32),
                OwnedValue::I64(num) if *num >= 0 => Some(*num as u32),
                _ => None,
            })
            .unwrap_or(0);

        results.push(Bm25Hit {
            content,
            file_path,
            chunk_index,
            score,
        });
    }

    Ok(results)
}

pub fn clear_index(db_path: &str) -> Result<(), String> {
    let index_dir = index_directory_for_db(db_path);

    if index_dir.exists() {
        fs::remove_dir_all(&index_dir)
            .map_err(|e| format!("Failed to clear search index directory: {e}"))?;
    }

    Ok(())
}

fn value_to_string(value: &OwnedValue) -> Option<String> {
    match value {
        OwnedValue::Str(text) => Some(text.clone()),
        OwnedValue::PreTokStr(pre) => Some(pre.text.clone()),
        OwnedValue::U64(num) => Some(num.to_string()),
        OwnedValue::I64(num) => Some(num.to_string()),
        OwnedValue::F64(num) => Some(num.to_string()),
        OwnedValue::Bool(val) => Some(val.to_string()),
        OwnedValue::Bytes(bytes) => String::from_utf8(bytes.clone()).ok(),
        OwnedValue::Facet(facet) => Some(facet.to_path_string()),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_index_path_builder() {
        let path = index_directory_for_db("/tmp/test.sqlite");
        assert!(path.ends_with("test_bm25_index"));
    }
}
