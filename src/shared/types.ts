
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

// Chat types
export interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: string
    modelId?: string
}

export interface Conversation {
    id: string
    title: string
    messages: Message[]
    modelId: string
    createdAt: string
    updatedAt: string
}

export interface ConversationSummary {
    id: string
    title: string
    lastMessage: string
    messageCount: number
    modelId: string
    createdAt: string
    updatedAt: string
}

export interface ConversationIndex {
    conversations: ConversationSummary[]
    lastUpdated: string
}