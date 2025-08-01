import { contextBridge, ipcRenderer } from 'electron'

if (!process.contextIsolated) {
  throw new Error('Context isolation is not enabled')
}

try {
  contextBridge.exposeInMainWorld('context', {
    // TODO: add functions to expose to the renderer process
  })
  contextBridge.exposeInMainWorld('system', {
    getUsage: () => ipcRenderer.invoke('getCpuUsage'),
    getRam: () => ipcRenderer.invoke('getRamInfo'),
  })
  contextBridge.exposeInMainWorld('models', {
    checkModels: () => ipcRenderer.invoke('checkModels'),
    getModels: () => ipcRenderer.invoke('getModels'),
  })
  contextBridge.exposeInMainWorld('conversations', {
    create: (title: string, modelId: string) => ipcRenderer.invoke('createConversation', title, modelId),
    load: (id: string) => ipcRenderer.invoke('loadConversation', id),
    save: (conversation: any) => ipcRenderer.invoke('saveConversation', conversation),
    addMessage: (conversationId: string, message: any) => ipcRenderer.invoke('addMessageToConversation', conversationId, message),
    delete: (id: string) => ipcRenderer.invoke('deleteConversation', id),
    loadIndex: () => ipcRenderer.invoke('loadConversationsIndex'),
  })
} catch (error) {
  console.error(error)
}
