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
    downloadFromUrl: (url: string, fileName?: string) =>
      ipcRenderer.invoke('models:downloadFromUrl', { url, fileName }),
    cancelDownload: () => ipcRenderer.invoke('models:cancelDownload'),
    onDownloadProgress: (callback: (progress: any) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: any) => callback(progress)
      ipcRenderer.on('models:downloadProgress', listener)
      return () => ipcRenderer.removeListener('models:downloadProgress', listener)
    },
  })
  contextBridge.exposeInMainWorld('conversations', {
    create: (title: string, modelId: string) => ipcRenderer.invoke('createConversation', title, modelId),
    load: (id: string) => ipcRenderer.invoke('loadConversation', id),
    save: (conversation: Conversation) => ipcRenderer.invoke('saveConversation', conversation),
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => 
      ipcRenderer.invoke('addMessageToConversation', conversationId, message),
    delete: (id: string) => ipcRenderer.invoke('deleteConversation', id),
    loadIndex: () => ipcRenderer.invoke('loadConversationsIndex'),
  })
  contextBridge.exposeInMainWorld('rag', {
    isAvailable: () => ipcRenderer.invoke('rag:isAvailable'),
    selectFolders: () => ipcRenderer.invoke('rag:selectFolders'),
    indexFolder: (folderPath: string) =>
      ipcRenderer.invoke('rag:indexFolder', folderPath),
    search: (query: string, topK?: number) =>
      ipcRenderer.invoke('rag:search', query, topK),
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
