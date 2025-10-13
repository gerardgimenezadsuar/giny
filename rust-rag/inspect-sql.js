#!/usr/bin/env node

/**
 * SQL Database Inspector
 * Directly queries the SQLite database to show detailed information
 * Usage: node inspect-sql.js [path-to-db]
 */

const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');

// Get database path from argument or use default app location
const dbPath = process.argv[2] || path.join(
  os.homedir(),
  'Library/Application Support/desktop-openai/rag.db'
);

console.log('RAG Database SQL Inspector');
console.log('============================\n');
console.log('Database:', dbPath);

try {
  const db = new Database(dbPath, { readonly: true });

  // Check if tables exist
  const tables = db.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' ORDER BY name
  `).all();

  console.log('\n📋 Tables:');
  tables.forEach(t => console.log(`  - ${t.name}`));

  // Get chunks count and sample
  const chunksCount = db.prepare('SELECT COUNT(*) as count FROM chunks').get();
  console.log('\n📦 Chunks:');
  console.log(`  Total: ${chunksCount.count}`);

  if (chunksCount.count > 0) {
    const chunks = db.prepare(`
      SELECT id, file_path, chunk_index,
             substr(content, 1, 60) as content_preview,
             length(embedding) as embedding_size,
             created_at
      FROM chunks
      ORDER BY created_at DESC
      LIMIT 5
    `).all();

    console.log('\n  Recent chunks:');
    chunks.forEach(c => {
      console.log(`    [${c.id}] ${path.basename(c.file_path)} #${c.chunk_index}`);
      console.log(`        "${c.content_preview}..."`);
      console.log(`        Embedding: ${c.embedding_size} bytes`);
    });
  }

  // Get files count and list
  const filesCount = db.prepare('SELECT COUNT(*) as count FROM files').get();
  console.log('\n📄 Files:');
  console.log(`  Total: ${filesCount.count}`);

  if (filesCount.count > 0) {
    const files = db.prepare(`
      SELECT file_path, folder_path, last_indexed
      FROM files
      ORDER BY last_indexed DESC
    `).all();

    console.log('\n  Indexed files:');
    files.forEach((f, i) => {
      console.log(`    ${i + 1}. ${f.file_path}`);
      console.log(`       Indexed: ${f.last_indexed}`);
    });
  }

  // Get folders
  const folders = db.prepare(`
    SELECT folder_path, indexed_at
    FROM folders
    ORDER BY indexed_at DESC
  `).all();

  console.log('\n📁 Folders:');
  console.log(`  Total: ${folders.length}`);

  if (folders.length > 0) {
    folders.forEach((f, i) => {
      console.log(`    ${i + 1}. ${f.folder_path}`);
      console.log(`       Indexed: ${f.indexed_at}`);
    });
  }

  // Database file size
  const stats = require('fs').statSync(dbPath);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
  console.log('\n💾 Database Size:', sizeMB, 'MB');

  // Average embedding dimensions
  if (chunksCount.count > 0) {
    const sample = db.prepare('SELECT embedding FROM chunks LIMIT 1').get();
    const dimensions = sample.embedding.length / 4; // 4 bytes per f32
    console.log('📊 Embedding Dimensions:', dimensions);
  }

  db.close();
  console.log('\n✅ Inspection complete');

} catch (error) {
  if (error.code === 'SQLITE_CANTOPEN') {
    console.error('\n❌ Error: Database file not found');
    console.error('   Make sure you\'ve indexed at least one folder first');
  } else {
    console.error('\n❌ Error:', error.message);
  }
  process.exit(1);
}
