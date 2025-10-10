import { CpuUsage, RamInfo, Model, Conversation, ConversationSummary, Message, ModelConfig, InferenceResponse } from '@shared/types'

export interface IElectronAPI {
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
}

declare global {
  interface Window {
    system: IElectronAPI['system']
    settings: IElectronAPI['settings']
    models: IElectronAPI['models']
    conversations: IElectronAPI['conversations']
  }
}
