
export const REFRESH_CPU_INTERVAL = 5000

export const MODEL_DEFAULTS = {
    temperature: 0.7,
    topP: 0.9,
    topK: 40,
    maxTokens: 2048,
    contextLength: 4096
}

export const MODEL_SETTINGS = {
    contextSize: 16384,
    threads: 4,
    // Use Metal offloading on Apple Silicon; "auto" lets node-llama-cpp decide how many layers fit in VRAM
    gpuLayers: 'auto' as const,
    // Enable flash attention by default when supported to speed up inference
    flashAttention: true
}

export const DEFAULT_MAX_LOADED_MODELS = 2
export const MAX_MAX_LOADED_MODELS = 8
export const DEFAULT_CONTEXT_CAP = 1 * 1024 * 1024 * 1024 // 1 GB

export const DEFAULT_RAG_TOP_K = 5
export const MIN_RAG_TOP_K = 2
export const MAX_RAG_TOP_K = 7

export const MAIN_VIEWS = {
    main: 'main',
    settings: 'settings',
    project: 'project',
}

// UI layout
export const MIN_DOC_WIDTH = 280 // px
export const MIN_MAIN_WIDTH = 560 // px
