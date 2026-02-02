<p align="center">
  <img src="resources/icon.png" alt="giny icon" width="120">
</p>
<h1 align="center">giny — Local-first chat with a fast, local RAG indexer</h1>

> Private, local LLM workflows. No cloud required.

<p align="center">
  <img src="assets/screenshots/home.png" alt="Giny Home" width="900">
</p>

## What is Giny?

Giny is a desktop app for private, local LLM workflows. Chat with local models, organize work in projects, and enrich conversations with RAG over your own files.

## Highlights

- Local-first chat with GGUF models via Ollama
- Projects with dedicated conversations and optional RAG context
- Index local folders and browse retrieved fragments in a Doc Panel
- Standalone search across indexed files
- Model management and inference settings (temperature, top-p, top-k, max tokens)
- System controls: context cap, top-k, and concurrent model limits

## Language

Giny is developed by cienciadedades.cat, and the UI is currently fully in Catalan.
Contributions for additional languages are welcome.

## Recognition

Giny was one of the winners of Projecte Aina, organized by Barcelona Supercomputing Center.


## Releases

Latest: **v1.0.1** (Jan 30, 2026)

- Added tool use with web fetch and DOCX generation
- Added standalone search across indexed files
- Switched to Ollama as the main engine
- Windows build coming soon

Assets:
- `giny-1.0.1.dmg` (macOS)

Previous: **v1.0.0** (Nov 27, 2025)

## Install

Download the latest release from GitHub Releases and run the installer.

## Development

### Install

```bash
yarn
```

### Run

```bash
yarn dev
```

### Build

```bash
# For Windows
yarn build:win

# For macOS
yarn build:mac

# For Linux
yarn build:linux
```

## Roadmap

- Windows build
- More model presets
- Hybrid search: combine current BM25 with a lightweight embedding model
- Additional document formats

## Contributing

PRs and issues are welcome. Please include clear steps to reproduce and screenshots when relevant.

## License

GPL-3.0. See `LICENSE`.

---

<p align="center">
  <img src="assets/branding/cienciadedades-cat.png" alt="Ciencia de Dades" width="140" style="margin: 0 10px;">
  <img src="assets/branding/bsc.png" alt="Barcelona Supercomputing Center" width="140" style="margin: 0 10px;">
  <img src="assets/branding/aina.png" alt="Projecte Aina" width="120" style="margin: 0 10px;">
</p>
