# Rust RAG Module

Native Rust module for RAG (Retrieval-Augmented Generation) functionality in the Electron desktop app.

## Features

- **Text Chunking**: Recursive character splitting with configurable overlap
- **BM25 Search**: Tantivy-backed full-text index for fast lexical retrieval
- **Index Tracking**: SQLite metadata store for chunks, files, and folders
- **File Indexing**: Automatic folder traversal and file processing
- **N-API Bridge**: Seamless Node.js integration via napi-rs with async tasks

## Building

```bash
# Install dependencies
npm install

# Build release version
npm run build

# Build debug version
npm run build:debug

# Run Rust tests
npm test
```

## Usage from Node.js

```typescript
import { RagEngine } from './rust-rag'

// Initialize
const rag = new RagEngine('./rag.db')
await rag.initialize()

// Index a folder (API key is ignored while semantic embeddings are disabled)
const result = await rag.indexFolder('/path/to/folder', '')
console.log(`Indexed ${result.totalFiles} files, ${result.totalChunks} chunks`)

// Search (BM25 only; API key currently ignored)
const results = await rag.search('your query here', '', 5)
results.forEach(r => {
  console.log(`${r.filePath} (${r.similarity.toFixed(2)}): ${r.content}`)
})

// Get stats
const stats = await rag.getStats()
console.log(`Total: ${stats.totalChunks} chunks from ${stats.totalFiles} files`)

// Clear all data
await rag.clear()
```

## Architecture

- `chunker.rs`: Text splitting and file type detection
- `database.rs`: SQLite operations and index bookkeeping
- `search_index.rs`: Tantivy-backed BM25 index builder and search helpers
- `indexer.rs`: Folder traversal and batch processing
- `retriever.rs`: Query processing and BM25 search
- `lib.rs`: N-API bindings and public interface
