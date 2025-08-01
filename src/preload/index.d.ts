import { CpuUsage, RamInfo, Model, Conversation, ConversationSummary, Message } from '@shared/types'

export interface IElectronAPI {
  system: {
    getUsage: () => Promise<CpuUsage>
    getRam: () => Promise<RamInfo>
  }
  models: {
    checkModels: () => Promise<boolean>
    getModels: () => Promise<Model[]>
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
    models: IElectronAPI['models']
    conversations: IElectronAPI['conversations']
  }
}
