import * as dotenv from 'dotenv'
import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import iconPng from '../../resources/icon.png?asset'
import iconWin from '../../build/icon.ico?asset'
import iconMac from '../../build/icon.icns?asset'
import { 
    getCpuUsage, 
    getRamInfo, 
    checkModels, 
    getAvailableModels, 
    initializeDirectories, 
    initializeConversationsIndex,
    initializeProjectsIndex,
    createProject,
    loadProject,
    saveProject,
    deleteProject,
    loadProjectsIndex,
    createConversation, 
    loadConversation, 
    saveConversation, 
    addMessageToConversation, 
    deleteConversation, 
    loadConversationsIndex,
    loadModel,
    unloadModel,
    generateResponse,
    getLoadedModels,
    enforceLoadedModelsLimit,
    loadSettings,
    updateSettings,
    getSecureApiKey,
    setSecureApiKey,
    getFolderSize,
    downloadModelFromUrl,
    cancelModelDownload,
    getAppPaths,
    syncBundledModels,
    executeTool,
} from './lib'
import type { GenerationOptions } from '@shared/types'
import type { ExecuteToolPayload } from './lib/tools'
import { clearRag, getRagStats, indexFolder, isRagAvailable, searchRag, listRagFiles, deleteRagFile, selectFolders } from './lib/rag'
import { 
    checkOllamaConnection, 
    getOllamaModels, 
    generateOllamaResponse, 
    chatOllama,
    pullOllamaModel,
    deleteOllamaModel,
    getOllamaModelName
} from './lib/ollama'
import {
    initializeOllama,
    getOllamaStatus,
    startOllamaServer,
    stopOllamaServer,
    installOllama,
    cleanupOllama
} from './lib/ollamaManager'

dotenv.config()


function getPlatformIcon(): string {
  if (process.platform === 'win32') {
    return iconWin
  }

  if (process.platform === 'darwin') {
    return iconMac
  }

  return iconPng
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    icon: getPlatformIcon(),
    center: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // deny more than one window
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  // set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // initialize file system before creating window
  try {
    await initializeDirectories()
    await syncBundledModels()
    await initializeConversationsIndex()
    await initializeProjectsIndex()
    console.log('File system initialized successfully')
  } catch (error) {
    console.error('Failed to initialize file system:', error)
    // continue anyway, but log the error
  }

  // Start bundled Ollama by default (best-effort, do not block app startup)
  ;(async () => {
    try {
      await initializeOllama(true)
    } catch (error) {
      console.warn('Ollama auto-initialize failed (continuing without Ollama):', error)
    }
  })()

  // System info event handlers
  ipcMain.handle('getCpuUsage', () => getCpuUsage())
  ipcMain.handle('getRamInfo', () => getRamInfo())
  
  // Models event handlers
  ipcMain.handle('checkModels', () => checkModels())
  ipcMain.handle('getModels', () => getAvailableModels())
  ipcMain.handle('getLoadedModels', () => getLoadedModels())
  ipcMain.handle('loadModel', async (_, modelId: string) => {
    try {
      const success = await loadModel(modelId)
      return { success, error: null }
    } catch (error: any) {
      console.error('Error in loadModel IPC handler:', error)
      return {
        success: false,
        error: {
          message: error?.message || 'Unknown error loading model',
          code: error?.code || 'UNKNOWN_ERROR',
          details: error?.originalError?.message || error?.fallbackError?.message || undefined
        }
      }
    }
  }) // TODO: Crear funció a part
  ipcMain.handle('unloadModel', (_, modelId: string) => unloadModel(modelId))
  ipcMain.handle('generateResponse', (_, modelId: string, prompt: string, config: any, options?: GenerationOptions) => 
    generateResponse(modelId, prompt, config, undefined, options)
  )
  ipcMain.handle('generateResponseStream', async (event, requestId: string, modelId: string, prompt: string, config: any, options?: GenerationOptions) => {
    try {
      const response = await generateResponse(modelId, prompt, config, (token: string) => {
        event.sender.send('models:responseStreamChunk', { requestId, token })
      }, options)
      event.sender.send('models:responseStreamEnd', { requestId })
      return response
    } catch (error: any) {
      event.sender.send('models:responseStreamError', { 
        requestId, 
        message: error?.message || 'Error generating response',
        code: error?.code
      })
      throw error
    }
  })
  ipcMain.handle('models:enforceLimit', (_, limit?: number) => enforceLoadedModelsLimit(limit))
  ipcMain.handle('models:downloadFromUrl', async (evt, options: { url: string; fileName?: string }) => {
    if (!options?.url) {
      throw new Error('Cal un enllaç vàlid de Hugging Face')
    }
    return downloadModelFromUrl(options.url, options.fileName, (progress) => {
      evt.sender.send('models:downloadProgress', progress)
    })
  })
  ipcMain.handle('models:cancelDownload', () => cancelModelDownload())

  // Ollama event handlers
  ipcMain.handle('ollama:checkConnection', () => checkOllamaConnection())
  ipcMain.handle('ollama:getModels', () => getOllamaModels())
  ipcMain.handle('ollama:pullModel', async (evt, modelName: string) => {
    return pullOllamaModel(modelName, (status, completed, total) => {
      evt.sender.send('ollama:pullProgress', { modelName, status, completed, total })
    })
  })
  ipcMain.handle('ollama:deleteModel', (_, modelName: string) => deleteOllamaModel(modelName))
  
  // Ollama Manager handlers (for bundled Ollama)
  ipcMain.handle('ollama:getStatus', () => getOllamaStatus())
  ipcMain.handle('ollama:initialize', async (_, autoStart?: boolean) => initializeOllama(autoStart))
  ipcMain.handle('ollama:install', async (evt) => {
    return installOllama((percent, message) => {
      evt.sender.send('ollama:installProgress', { percent, message })
    })
  })
  ipcMain.handle('ollama:startServer', () => startOllamaServer())
  ipcMain.handle('ollama:stopServer', () => stopOllamaServer())
  ipcMain.handle('ollama:generate', async (evt, requestId: string, modelId: string, prompt: string, config: any) => {
    console.log('[IPC ollama:generate] Called with modelId:', modelId)
    try {
      const modelName = getOllamaModelName(modelId)
      console.log('[IPC ollama:generate] Extracted model name:', modelName)
      const response = await generateOllamaResponse(modelName, prompt, config, (token: string) => {
        evt.sender.send('models:responseStreamChunk', { requestId, token })
      })
      evt.sender.send('models:responseStreamEnd', { requestId })
      return response
    } catch (error: any) {
      console.error('[IPC ollama:generate] Error:', error)
      evt.sender.send('models:responseStreamError', { 
        requestId, 
        message: error?.message || 'Error generating Ollama response',
        code: 'OLLAMA_ERROR'
      })
      throw error
    }
  })
  ipcMain.handle('ollama:chat', async (evt, requestId: string, modelId: string, messages: any[], config: any) => {
    try {
      const modelName = getOllamaModelName(modelId)
      const response = await chatOllama(modelName, messages, config, (token: string) => {
        evt.sender.send('models:responseStreamChunk', { requestId, token })
      })
      evt.sender.send('models:responseStreamEnd', { requestId })
      return response
    } catch (error: any) {
      evt.sender.send('models:responseStreamError', { 
        requestId, 
        message: error?.message || 'Error in Ollama chat',
        code: 'OLLAMA_ERROR'
      })
      throw error
    }
  })

  // Conversations event handlers
  ipcMain.handle('createConversation', (_, title: string, modelId: string, projectId?: string) => 
    createConversation(title, modelId, projectId)
  )
  ipcMain.handle('loadConversation', (_, id: string) => loadConversation(id))
  ipcMain.handle('saveConversation', (_, conversation) => saveConversation(conversation))
  ipcMain.handle('addMessageToConversation', (_, conversationId: string, message) => 
    addMessageToConversation(conversationId, message)
  )
  ipcMain.handle('deleteConversation', (_, id: string) => deleteConversation(id))
  ipcMain.handle('loadConversationsIndex', () => loadConversationsIndex())

  // Projects event handlers
  ipcMain.handle('projects:create', (_evt, name: string, folders?: string[]) => createProject(name, folders || []))
  ipcMain.handle('projects:load', (_evt, id: string) => loadProject(id))
  ipcMain.handle('projects:save', (_evt, project) => saveProject(project))
  ipcMain.handle('projects:delete', (_evt, id: string) => deleteProject(id))
  ipcMain.handle('projects:loadIndex', () => loadProjectsIndex())

  // RAG event handlers
  ipcMain.handle('rag:isAvailable', () => isRagAvailable())
  ipcMain.handle('rag:indexFolder', (_, folderPath: string) =>
    indexFolder(folderPath)
  )
  ipcMain.handle('rag:selectFolders', async () => selectFolders())
  ipcMain.handle('rag:search', (_, query: string, topK?: number, folders?: string[]) =>
    searchRag(query, topK, folders)
  )
  ipcMain.handle('rag:getStats', () => getRagStats())
  ipcMain.handle('rag:clear', () => clearRag())
  ipcMain.handle('rag:listFiles', () => listRagFiles())
  ipcMain.handle('rag:deleteFile', (_, filePath: string) => deleteRagFile(filePath))

  // Get API key from environment
  ipcMain.handle('getApiKey', async () => getSecureApiKey())

  // Save API key securely
  ipcMain.handle('setApiKey', async (_evt, apiKey: string) => setSecureApiKey(apiKey))

  // Settings event handlers
  ipcMain.handle('getSettings', () => loadSettings())
  ipcMain.handle('updateSettings', (_evt, partial) => updateSettings(partial))

  // Files helpers
  ipcMain.handle('files:openPath', (_evt, filePath: string) => shell.openPath(filePath))
  ipcMain.handle('files:openModelsFolder', () => {
    const { modelsPath } = getAppPaths()
    return shell.openPath(modelsPath)
  })
  ipcMain.handle('files:showInFolder', (_evt, filePath: string) => shell.showItemInFolder(filePath))
  ipcMain.handle('files:getFolderSize', (_evt, folderPath: string) => getFolderSize(folderPath))

  // Tools
  ipcMain.handle('tools:execute', (_evt, payload: ExecuteToolPayload) => executeTool(payload))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Cleanup Ollama on app quit
app.on('will-quit', async (event) => {
  event.preventDefault()
  try {
    await cleanupOllama()
  } catch (error) {
    console.error('Error during Ollama cleanup:', error)
  }
  app.exit()
})
