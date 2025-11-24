import { Conversation, ConversationSummary, ConversationIndex, Message } from '@shared/types'
import { 
    getConversationPath, 
    getConversationsIndexPath, 
    readJsonFile, 
    writeJsonFile, 
    deleteFile,
    fileExists 
} from './fileSystem'


const generateConversationId = (): string => {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export const createConversation = async (
    title: string, 
    modelId: string,
    projectId?: string
): Promise<Conversation> => {
    try {
        const id = generateConversationId()
        const now = new Date().toISOString()
        
        const conversation: Conversation = {
            id,
            title,
            messages: [],
            modelId,
            createdAt: now,
            updatedAt: now,
            isPinned: false,
            projectId
        }
        
        const conversationPath = getConversationPath(id)
        await writeJsonFile(conversationPath, conversation)
        // update index
        await addConversationToIndex(conversation)
        console.log('Conversation created:', id)
        return conversation
    } catch (error) {
        console.error('Error creating conversation:', error)
        throw error
    }
}

export const loadConversation = async (id: string): Promise<Conversation | null> => {
    try {
        const conversationPath = getConversationPath(id)
        const conversation = await readJsonFile<Conversation>(conversationPath)
        
        if (!conversation) {
            console.error('Conversation not found:', id)
            return null
        }
        
        return conversation
    } catch (error) {
        console.error('Error loading conversation:', error)
        return null
    }
}

// Save a conversation (update existing)
export const saveConversation = async (conversation: Conversation): Promise<boolean> => {
    try {
        const conversationPath = getConversationPath(conversation.id)
        conversation.updatedAt = new Date().toISOString()

        await writeJsonFile(conversationPath, conversation)
        await updateConversationInIndex(conversation)
        console.log('Conversation saved:', conversation.id)
        return true
    } catch (error) {
        console.error('Error saving conversation:', error)
        return false
    }
}

export const addMessageToConversation = async (
    conversationId: string, 
    message: Omit<Message, 'id' | 'timestamp'>
): Promise<Conversation | null> => {
    try {
        const conversation = await loadConversation(conversationId)
        if (!conversation) {
            console.error('Conversation not found for adding message:', conversationId)
            return null
        }

        const newMessage: Message = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
            ...message
        }
        
        // add message to conversation
        conversation.messages.push(newMessage)
        conversation.updatedAt = new Date().toISOString()
        
        await saveConversation(conversation)
        
        console.log('Message added to conversation:', conversationId)
        return conversation
    } catch (error) {
        console.error('Error adding message to conversation:', error)
        return null
    }
}

export const deleteConversation = async (id: string): Promise<boolean> => {
    try {
        const conversationPath = getConversationPath(id)
        
        if (await fileExists(conversationPath)) {
            await deleteFile(conversationPath)
        }
        
        await removeConversationFromIndex(id)
        
        console.log('Conversation deleted:', id)
        return true
    } catch (error) {
        console.error('Error deleting conversation:', error)
        return false
    }
}

// Load all conversations (summary only)
export const loadConversationsIndex = async (): Promise<ConversationSummary[]> => {
    try {
        const indexPath = getConversationsIndexPath()
        const index = await readJsonFile<ConversationIndex>(indexPath)
        
        if (!index) {
            console.error('Conversations index not found')
            return []
        }
        
        return index.conversations
    } catch (error) {
        console.error('Error loading conversations index:', error)
        return []
    }
}

const addConversationToIndex = async (conversation: Conversation): Promise<void> => {
    try {
        const indexPath = getConversationsIndexPath()
        const index = await readJsonFile<ConversationIndex>(indexPath) || {
            conversations: [],
            lastUpdated: new Date().toISOString()
        }
        
        const summary: ConversationSummary = {
            id: conversation.id,
            title: conversation.title,
            lastMessage: conversation.messages.length > 0 
                ? conversation.messages[conversation.messages.length - 1].content 
                : '',
            messageCount: conversation.messages.length,
            modelId: conversation.modelId,
            createdAt: conversation.createdAt,
            updatedAt: conversation.updatedAt,
            isPinned: conversation.isPinned,
            projectId: conversation.projectId
        }
        
        index.conversations.unshift(summary) // add to beginning
        index.lastUpdated = new Date().toISOString()
        
        await writeJsonFile(indexPath, index)
    } catch (error) {
        console.error('Error adding conversation to index:', error)
        throw error
    }
}

const updateConversationInIndex = async (conversation: Conversation): Promise<void> => {
    try {
        const indexPath = getConversationsIndexPath()
        const index = await readJsonFile<ConversationIndex>(indexPath)
        
        if (!index) {
            console.error('Conversations index not found for update')
            return
        }
        
        // if the conversation is empty, remove it from the index
        if (conversation.messages.length === 0) {
            index.conversations = index.conversations.filter(c => c.id !== conversation.id)
            console.log('Empty conversation removed from index:', conversation.id)
        } else {
            const summary: ConversationSummary = {
                id: conversation.id,
                title: conversation.title,
                lastMessage: conversation.messages.length > 0 
                    ? conversation.messages[conversation.messages.length - 1].content 
                    : '',
                messageCount: conversation.messages.length,
                modelId: conversation.modelId,
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
                isPinned: conversation.isPinned,
                projectId: conversation.projectId
            }
            
            // find and update existing conversation
            const existingIndex = index.conversations.findIndex(c => c.id === conversation.id)
            if (existingIndex !== -1) {
                index.conversations[existingIndex] = summary
            } else {
                index.conversations.unshift(summary)
            }
        }
        
        index.lastUpdated = new Date().toISOString()
        await writeJsonFile(indexPath, index)
    } catch (error) {
        console.error('Error updating conversation in index:', error)
        throw error
    }
}

const removeConversationFromIndex = async (id: string): Promise<void> => {
    try {
        const indexPath = getConversationsIndexPath()
        const index = await readJsonFile<ConversationIndex>(indexPath)
        
        if (!index) {
            console.error('Conversations index not found for removal')
            return
        }
        
        index.conversations = index.conversations.filter(c => c.id !== id)
        index.lastUpdated = new Date().toISOString()
        
        await writeJsonFile(indexPath, index)
    } catch (error) {
        console.error('Error removing conversation from index:', error)
        throw error
    }
} 