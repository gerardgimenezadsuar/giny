#!/usr/bin/env node

/**
 * Database Inspection Tool
 * Usage: node inspect-db.js [path-to-db]
 */

const rag = require('./rust-rag.darwin-arm64.node');
const path = require('path');
const os = require('os');

// Get database path from argument or use default app location
const dbPath = process.argv[2] || path.join(
  os.homedir(),
  'Library/Application Support/desktop-openai/rag.db'
);

console.log('RAG Database Inspector');
console.log('========================\n');
console.log('Database:', dbPath);

try {
  const engine = new rag.RagEngine(dbPath);
  engine.initialize();

  const stats = engine.getStats();

  console.log('\n📈 Statistics:');
  console.log('  Total Chunks:', stats.totalChunks);
  console.log('  Total Files:', stats.totalFiles);
  console.log('  Indexed Folders:', stats.indexedFolders.length);

  if (stats.indexedFolders.length > 0) {
    console.log('\n📁 Indexed Folders:');
    stats.indexedFolders.forEach((folder, i) => {
      console.log(`  ${i + 1}. ${folder}`);
    });
  }

  if (stats.totalChunks === 0) {
    console.log('\n⚠️  No data found in database');
    console.log('   Run indexing first or check if you\'re using the correct database path');
  }

  console.log('\n✅ Inspection complete');
} catch (error) {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
}
