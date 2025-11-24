import { contextBridge, ipcRenderer } from 'electron'
import { Conversation, Message, ModelConfig, AppSettings } from '@shared/types'


if (!process.contextIsolated) {
  throw new Error('Context isolation is not enabled')
}

try {
  contextBridge.exposeInMainWorld('api', {
    getApiKey: () => ipcRenderer.invoke('getApiKey'),
    setApiKey: (apiKey: string) => ipcRenderer.invoke('setApiKey', apiKey),
  })
  contextBridge.exposeInMainWorld('system', {
    getUsage: () => ipcRenderer.invoke('getCpuUsage'),
    getRam: () => ipcRenderer.invoke('getRamInfo'),
  })
  contextBridge.exposeInMainWorld('models', {
    checkModels: () => ipcRenderer.invoke('checkModels'),
    getModels: () => ipcRenderer.invoke('getModels'),
    loadModel: (modelId: string) => ipcRenderer.invoke('loadModel', modelId),
    unloadModel: (modelId: string) => ipcRenderer.invoke('unloadModel', modelId),
    generateResponse: (modelId: string, prompt: string, config: ModelConfig) => 
      ipcRenderer.invoke('generateResponse', modelId, prompt, config),
    getLoadedModels: () => ipcRenderer.invoke('getLoadedModels'),
    enforceLimit: (limit?: number) => ipcRenderer.invoke('models:enforceLimit', limit),
  })
  contextBridge.exposeInMainWorld('conversations', {
    create: (title: string, modelId: string, projectId?: string) => ipcRenderer.invoke('createConversation', title, modelId, projectId),
    load: (id: string) => ipcRenderer.invoke('loadConversation', id),
    save: (conversation: Conversation) => ipcRenderer.invoke('saveConversation', conversation),
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => 
      ipcRenderer.invoke('addMessageToConversation', conversationId, message),
    delete: (id: string) => ipcRenderer.invoke('deleteConversation', id),
    loadIndex: () => ipcRenderer.invoke('loadConversationsIndex'),
  })
  contextBridge.exposeInMainWorld('projects', {
    create: (name: string, folders?: string[]) => ipcRenderer.invoke('projects:create', name, folders),
    load: (id: string) => ipcRenderer.invoke('projects:load', id),
    save: (project: any) => ipcRenderer.invoke('projects:save', project),
    delete: (id: string) => ipcRenderer.invoke('projects:delete', id),
    loadIndex: () => ipcRenderer.invoke('projects:loadIndex'),
  })
  contextBridge.exposeInMainWorld('rag', {
    isAvailable: () => ipcRenderer.invoke('rag:isAvailable'),
    selectFolders: () => ipcRenderer.invoke('rag:selectFolders'),
    indexFolder: (folderPath: string) =>
      ipcRenderer.invoke('rag:indexFolder', folderPath),
    search: (query: string, topK?: number, folders?: string[]) =>
      ipcRenderer.invoke('rag:search', query, topK, folders),
    getStats: () => ipcRenderer.invoke('rag:getStats'),
    clear: () => ipcRenderer.invoke('rag:clear'),
    listFiles: () => ipcRenderer.invoke('rag:listFiles'),
    deleteFile: (filePath: string) => ipcRenderer.invoke('rag:deleteFile', filePath),
  })
  contextBridge.exposeInMainWorld('settings', {
    get: () => ipcRenderer.invoke('getSettings'),
    update: (partial: Partial<AppSettings>) => ipcRenderer.invoke('updateSettings', partial)
  })
  contextBridge.exposeInMainWorld('files', {
    openPath: (filePath: string) => ipcRenderer.invoke('files:openPath', filePath),
    showInFolder: (filePath: string) => ipcRenderer.invoke('files:showInFolder', filePath),
    getFolderSize: (folderPath: string) => ipcRenderer.invoke('files:getFolderSize', folderPath),
  })
} catch (error) {
  console.error(error)
}
