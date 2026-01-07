import { CpuUsage, RamInfo, Model, Conversation, ConversationSummary, Message, ModelConfig, InferenceResponse, RagIndexResult, RagSearchResult, RagStats, AppSettings, AgentStatus, RagFileInfo, ModelDownloadProgress, ModelDownloadResult, ModelLoadResult, OllamaConnectionStatus, OllamaSetupStatus, FunctionCallResult, GenerationOptions } from '@shared/types'

export interface IElectronAPI {
  api: {
    getApiKey: () => Promise<string | null>
    setApiKey: (apiKey: string) => Promise<boolean>
  }
  system: {
    getUsage: () => Promise<CpuUsage>
    getRam: () => Promise<RamInfo>
  }
  settings: {
    get: () => Promise<AppSettings>
    update: (partial: Partial<AppSettings>) => Promise<AppSettings>
  }
  models: {
    checkModels: () => Promise<boolean>
    getModels: () => Promise<Model[]>
    loadModel: (modelId: string) => Promise<ModelLoadResult>
    unloadModel: (modelId: string) => Promise<boolean>
    generateResponse: (modelId: string, prompt: string, config: ModelConfig, options?: GenerationOptions) => Promise<InferenceResponse>
    generateResponseStream: (requestId: string, modelId: string, prompt: string, config: ModelConfig, options?: GenerationOptions) => Promise<InferenceResponse>
    onResponseStreamChunk: (callback: (payload: { requestId: string; token: string }) => void) => () => void
    onResponseStreamEnd: (callback: (payload: { requestId: string }) => void) => () => void
    onResponseStreamError: (callback: (payload: { requestId: string; message?: string; code?: string }) => void) => () => void
    getLoadedModels: () => Promise<string[]>
    enforceLimit: (limit?: number) => Promise<string[]>
    downloadFromUrl: (url: string, fileName?: string) => Promise<ModelDownloadResult>
    cancelDownload: () => Promise<boolean>
    onDownloadProgress: (callback: (progress: ModelDownloadProgress) => void) => () => void
  }
  conversations: {
    create: (title: string, modelId: string, projectId?: string) => Promise<Conversation>
    load: (id: string) => Promise<Conversation | null>
    save: (conversation: Conversation) => Promise<boolean>
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => Promise<Conversation | null>
    delete: (id: string) => Promise<boolean>
    loadIndex: () => Promise<ConversationSummary[]>
    test: () => Promise<{ success: boolean; message?: string; error?: string }>
  }
  toolActivity: {
    subscribe: (listener: (payload: any) => void) => () => void
  }
  rag: {
    isAvailable: () => Promise<boolean>
    selectFolders: () => Promise<string[]>
    indexFolder: (folderPath: string) => Promise<RagIndexResult>
    search: (query: string, topK?: number, folders?: string[]) => Promise<RagSearchResult[]>
    getStats: () => Promise<RagStats>
    clear: () => Promise<void>
    listFiles: () => Promise<RagFileInfo[]>
    deleteFile: (filePath: string) => Promise<void>
  }
  files: {
    openPath: (filePath: string) => Promise<string>
    openModelsFolder: () => Promise<string>
    showInFolder: (filePath: string) => Promise<void>
    getFolderSize: (folderPath: string) => Promise<number>
  }
  tools: {
    execute: (name: string, args?: Record<string, any>) => Promise<FunctionCallResult>
  }
  agent: {
    onStatusUpdate: (callback: (status: AgentStatus) => void) => () => void
    onStreamChunk: (callback: (chunk: string) => void) => () => void
    onStreamEnd: (callback: () => void) => () => void
  }
  ollama: {
    checkConnection: () => Promise<OllamaConnectionStatus>
    getModels: () => Promise<Model[]>
    pullModel: (modelName: string) => Promise<boolean>
    deleteModel: (modelName: string) => Promise<boolean>
    generate: (requestId: string, modelId: string, prompt: string, config: ModelConfig) => Promise<InferenceResponse>
    chat: (requestId: string, modelId: string, messages: Array<{ role: string; content: string }>, config: ModelConfig) => Promise<InferenceResponse>
    onPullProgress: (callback: (payload: { modelName: string; status: string; completed?: number; total?: number }) => void) => () => void
    // Ollama Manager APIs (for bundled Ollama)
    getStatus: () => Promise<OllamaSetupStatus>
    initialize: (autoStart?: boolean) => Promise<OllamaSetupStatus>
    install: () => Promise<boolean>
    startServer: () => Promise<boolean>
    stopServer: () => Promise<boolean>
    onInstallProgress: (callback: (payload: { percent: number; message: string }) => void) => () => void
    onInstallStart: (callback: () => void) => () => void
    onInstallComplete: (callback: (payload: { version: string }) => void) => () => void
    onInstallError: (callback: (payload: { error: string }) => void) => () => void
    onServerStarting: (callback: () => void) => () => void
    onServerStarted: (callback: () => void) => () => void
    onServerError: (callback: (payload: { error: string }) => void) => () => void
    onNeedsInstall: (callback: () => void) => () => void
  }
}

declare global {
  interface Window {
    api: IElectronAPI['api']
    system: IElectronAPI['system']
    settings: IElectronAPI['settings']
    models: IElectronAPI['models']
    conversations: IElectronAPI['conversations']
    toolActivity: IElectronAPI['toolActivity']
    rag: IElectronAPI['rag']
    files: IElectronAPI['files']
    tools: IElectronAPI['tools']
    agent: IElectronAPI['agent']
    ollama: IElectronAPI['ollama']
  }
}
