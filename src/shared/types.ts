
// System info types
export interface CpuUsage {
    usagePercentage: number
    cores: number
}

export interface RamInfo {
    used: number
    total: number
}

// Model types
export interface Model {
    id: string
    name: string
    path?: string
    size?: number
}

export interface ModelDownloadProgress {
    status: 'progress' | 'completed' | 'error' | 'cancelled'
    fileName: string
    downloaded: number
    total: number
    destPath?: string
    error?: string
}

export interface ModelDownloadResult {
    destPath: string
    fileName: string
    size: number
    total: number
}

export interface ModelConfig {
    temperature: number
    topP: number
    topK: number
    maxTokens: number
    contextLength: number
}

export type ResponseFormat =
    {
        type: 'text'
    } | 
    {
        type: 'json_schema'
        name: string
        schema: Record<string, any>
        strict?: boolean | null
    }

export interface GenerationOptions {
    responseFormat?: ResponseFormat
}

export interface InferenceResponse {
    text: string
    tokensUsed: number
    modelId: string
    structured?: unknown
}

// Chat types
export interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: string
    modelId?: string
    context?: {
        files: ContextFile[]
        chunksUsed?: number
        toolsUsed?: string[]
    }
}

export interface Conversation {
    id: string
    title: string
    messages: Message[]
    modelId: string
    createdAt: string
    updatedAt: string
    isPinned?: boolean
    projectId?: string
}

export interface ConversationSummary {
    id: string
    title: string
    lastMessage: string
    messageCount: number
    modelId: string
    createdAt: string
    updatedAt: string
    isPinned?: boolean
    projectId?: string
}

export interface ConversationIndex {
    conversations: ConversationSummary[]
    lastUpdated: string
}

// Function Calling Types
export interface FunctionCall {
    name: string
    arguments: string
}

export interface FunctionDefinition {
    name: string
    description: string
    usage?: string
    parameters: {
        type: string
        properties: Record<string, any>
        required: string[]
        additionalProperties?: boolean
    }
}

export interface FunctionCallResult {
    success: boolean
    data?: any
    error?: string
}

// RAG types
export interface RagIndexResult {
    totalFiles: number
    totalChunks: number
    failedFiles: string[]
}

export interface RagSearchResult {
    content: string
    filePath: string
    chunkIndex: number
    similarity: number
}

export interface RagStats {
    totalChunks: number
    totalFiles: number
    indexedFolders: string[]
}

export interface RagConfig {
    enabled: boolean
    topK: number
}

export interface SelectedCitation {
    content: string
    name?: string
    chunkIndex?: number
    similarity?: number
    index?: string
}

// Shared context types
export interface ContextFile {
    name: string
    weight?: number
    chunkIndex?: number
    snippet?: string
    content?: string
    index?: string
}

export interface ResponseContext {
    files: ContextFile[]
    chunksUsed?: number
}

// RAG files
export interface RagFileInfo {
    path: string
    size: number | null
}

// Agent status
export interface AgentStatus {
    type: 'rag' | 'function_call' | 'processing'
    message: string
    step?: number
    totalSteps?: number
    details?: any
}

// Settings types
export interface AppSettings {
    autoLoadOnStart?: boolean
    selectedModelId?: string
    ragContextEnabled?: boolean
    ContextCapBytes?: number
    maxLoadedModels?: number
    ragTopK?: number
    notificationsEnabled?: boolean
    docPanelWidth?: number
    modelConfigMode?: 'global' | 'perModel'
    globalModelConfig?: ModelConfig
    modelConfigs?: Record<string, ModelConfig>
}
