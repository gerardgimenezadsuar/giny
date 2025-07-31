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
  })
} catch (error) {
  console.error(error)
}
