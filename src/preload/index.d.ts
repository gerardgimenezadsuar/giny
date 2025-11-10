import { CpuUsage, RamInfo, Model, Conversation, ConversationSummary, Message, ModelConfig, InferenceResponse, RagIndexResult, RagSearchResult, RagStats, AppSettings, AgentStatus, RagFileInfo } from '@shared/types'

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
    loadModel: (modelId: string) => Promise<boolean>
    unloadModel: (modelId: string) => Promise<boolean>
    generateResponse: (modelId: string, prompt: string, config: ModelConfig) => Promise<InferenceResponse>
    getLoadedModels: () => Promise<string[]>
  }
  conversations: {
    create: (title: string, modelId: string) => Promise<Conversation>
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
  conversations: {
    create: (title: string) => Promise<Conversation>
    load: (id: string) => Promise<Conversation | null>
    save: (conversation: Conversation) => Promise<boolean>
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => Promise<Conversation | null>
    delete: (id: string) => Promise<boolean>
    loadIndex: () => Promise<ConversationSummary[]>
    test: () => Promise<{ success: boolean; message?: string; error?: string }>
  }
  rag: {
    isAvailable: () => Promise<boolean>
    selectFolder: () => Promise<string | null>
    indexFolder: (folderPath: string, apiKey: string) => Promise<RagIndexResult>
    search: (query: string, apiKey: string, topK?: number) => Promise<RagSearchResult[]>
    getStats: () => Promise<RagStats>
    clear: () => Promise<void>
    listFiles: () => Promise<RagFileInfo[]>
    deleteFile: (filePath: string) => Promise<void>
  }
  files: {
    openPath: (filePath: string) => Promise<string>
    showInFolder: (filePath: string) => Promise<void>
    getFolderSize: (folderPath: string) => Promise<number>
  }
  agent: {
    onStatusUpdate: (callback: (status: AgentStatus) => void) => () => void
    onStreamChunk: (callback: (chunk: string) => void) => () => void
    onStreamEnd: (callback: () => void) => () => void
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
    agent: IElectronAPI['agent']
  }
}
