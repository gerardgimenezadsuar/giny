import { contextBridge, ipcRenderer } from 'electron'
import { Conversation, Message, ModelConfig, AppSettings, GenerationOptions } from '@shared/types'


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
    generateResponse: (modelId: string, prompt: string, config: ModelConfig, options?: GenerationOptions) => 
      ipcRenderer.invoke('generateResponse', modelId, prompt, config, options),
    generateResponseStream: (requestId: string, modelId: string, prompt: string, config: ModelConfig, options?: GenerationOptions) =>
      ipcRenderer.invoke('generateResponseStream', requestId, modelId, prompt, config, options),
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
    onResponseStreamChunk: (callback: (payload: { requestId: string; token: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: { requestId: string; token: string }) => callback(payload)
      ipcRenderer.on('models:responseStreamChunk', listener)
      return () => ipcRenderer.removeListener('models:responseStreamChunk', listener)
    },
    onResponseStreamEnd: (callback: (payload: { requestId: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: { requestId: string }) => callback(payload)
      ipcRenderer.on('models:responseStreamEnd', listener)
      return () => ipcRenderer.removeListener('models:responseStreamEnd', listener)
    },
    onResponseStreamError: (callback: (payload: { requestId: string; message?: string; code?: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: { requestId: string; message?: string; code?: string }) => callback(payload)
      ipcRenderer.on('models:responseStreamError', listener)
      return () => ipcRenderer.removeListener('models:responseStreamError', listener)
    },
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
    openModelsFolder: () => ipcRenderer.invoke('files:openModelsFolder'),
    showInFolder: (filePath: string) => ipcRenderer.invoke('files:showInFolder', filePath),
    getFolderSize: (folderPath: string) => ipcRenderer.invoke('files:getFolderSize', folderPath),
  })
  contextBridge.exposeInMainWorld('ollama', {
    checkConnection: () => ipcRenderer.invoke('ollama:checkConnection'),
    getModels: () => ipcRenderer.invoke('ollama:getModels'),
    pullModel: (modelName: string) => ipcRenderer.invoke('ollama:pullModel', modelName),
    deleteModel: (modelName: string) => ipcRenderer.invoke('ollama:deleteModel', modelName),
    generate: (requestId: string, modelId: string, prompt: string, config: any) =>
      ipcRenderer.invoke('ollama:generate', requestId, modelId, prompt, config),
    chat: (requestId: string, modelId: string, messages: any[], config: any) =>
      ipcRenderer.invoke('ollama:chat', requestId, modelId, messages, config),
    onPullProgress: (callback: (payload: { modelName: string; status: string; completed?: number; total?: number }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: any) => callback(payload)
      ipcRenderer.on('ollama:pullProgress', listener)
      return () => ipcRenderer.removeListener('ollama:pullProgress', listener)
    },
    // Ollama Manager APIs (for bundled Ollama)
    getStatus: () => ipcRenderer.invoke('ollama:getStatus'),
    initialize: (autoStart?: boolean) => ipcRenderer.invoke('ollama:initialize', autoStart),
    install: () => ipcRenderer.invoke('ollama:install'),
    startServer: () => ipcRenderer.invoke('ollama:startServer'),
    stopServer: () => ipcRenderer.invoke('ollama:stopServer'),
    onInstallProgress: (callback: (payload: { percent: number; message: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: any) => callback(payload)
      ipcRenderer.on('ollama:installProgress', listener)
      return () => ipcRenderer.removeListener('ollama:installProgress', listener)
    },
    onInstallStart: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('ollama:installStart', listener)
      return () => ipcRenderer.removeListener('ollama:installStart', listener)
    },
    onInstallComplete: (callback: (payload: { version: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: any) => callback(payload)
      ipcRenderer.on('ollama:installComplete', listener)
      return () => ipcRenderer.removeListener('ollama:installComplete', listener)
    },
    onInstallError: (callback: (payload: { error: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: any) => callback(payload)
      ipcRenderer.on('ollama:installError', listener)
      return () => ipcRenderer.removeListener('ollama:installError', listener)
    },
    onServerStarting: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('ollama:serverStarting', listener)
      return () => ipcRenderer.removeListener('ollama:serverStarting', listener)
    },
    onServerStarted: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('ollama:serverStarted', listener)
      return () => ipcRenderer.removeListener('ollama:serverStarted', listener)
    },
    onServerError: (callback: (payload: { error: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: any) => callback(payload)
      ipcRenderer.on('ollama:serverError', listener)
      return () => ipcRenderer.removeListener('ollama:serverError', listener)
    },
    onNeedsInstall: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('ollama:needsInstall', listener)
      return () => ipcRenderer.removeListener('ollama:needsInstall', listener)
    },
  })

  contextBridge.exposeInMainWorld('tools', {
    execute: (name: string, args?: Record<string, any>) =>
      ipcRenderer.invoke('tools:execute', { name, args }),
  })
} catch (error) {
  console.error(error)
}
