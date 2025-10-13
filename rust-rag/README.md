# Rust RAG Module

Native Rust module for RAG (Retrieval-Augmented Generation) functionality in the Electron desktop app.

## Features

- **Text Chunking**: Recursive character splitting with configurable overlap
- **Embeddings**: OpenAI API integration for text-embedding-3-small model
- **Vector Storage**: SQLite-based vector database with cosine similarity search
- **File Indexing**: Automatic folder traversal and file processing
- **N-API Bridge**: Seamless Node.js integration via napi-rs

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

// Index a folder
const result = await rag.indexFolder('/path/to/folder', process.env.OPENAI_API_KEY)
console.log(`Indexed ${result.totalFiles} files, ${result.totalChunks} chunks`)

// Search
const results = await rag.search('your query here', process.env.OPENAI_API_KEY, 5)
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
- `database.rs`: SQLite operations and vector storage
- `embeddings.rs`: OpenAI API client for generating embeddings
- `indexer.rs`: Folder traversal and batch processing
- `retriever.rs`: Query processing and similarity search
- `lib.rs`: N-API bindings and public interface
