import { contextBridge, ipcRenderer } from 'electron'

if (!process.contextIsolated) {
  throw new Error('Context isolation is not enabled')
}

try {
  contextBridge.exposeInMainWorld('context', {
    // TODO: add functions to expose to the renderer process
  })
  contextBridge.exposeInMainWorld('cpu', {
    getUsage: () => ipcRenderer.invoke('getCpuUsage')
  })
} catch (error) {
  console.error(error)
}
