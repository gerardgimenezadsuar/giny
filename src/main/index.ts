import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { 
    getCpuUsage, 
    getRamInfo, 
    checkModels, 
    getAvailableModels, 
    initializeDirectories, 
    initializeConversationsIndex,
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
    getFolderSize
} from './lib'
import { clearRag, getRagStats, indexFolder, isRagAvailable, searchRag, listRagFiles, deleteRagFile } from './lib/rag'


function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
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
    await initializeConversationsIndex()
    console.log('File system initialized successfully')
  } catch (error) {
    console.error('Failed to initialize file system:', error)
    // continue anyway, but log the error
  }

  // System info event handlers
  ipcMain.handle('getCpuUsage', () => getCpuUsage())
  ipcMain.handle('getRamInfo', () => getRamInfo())
  
  // Models event handlers
  ipcMain.handle('checkModels', () => checkModels())
  ipcMain.handle('getModels', () => getAvailableModels())
  ipcMain.handle('getLoadedModels', () => getLoadedModels())
  ipcMain.handle('loadModel', async (_, modelId: string) => {
    const model = await loadModel(modelId)
    return model
  }) // TODO: Crear funció a part
  ipcMain.handle('unloadModel', (_, modelId: string) => unloadModel(modelId))
  ipcMain.handle('generateResponse', (_, modelId: string, prompt: string, config: any) => 
    generateResponse(modelId, prompt, config)
  )
  ipcMain.handle('models:enforceLimit', (_, limit?: number) => enforceLoadedModelsLimit(limit))

  // Conversations event handlers
  ipcMain.handle('createConversation', (_, title: string, modelId: string) => 
    createConversation(title, modelId)
  )
  ipcMain.handle('loadConversation', (_, id: string) => loadConversation(id))
  ipcMain.handle('saveConversation', (_, conversation) => saveConversation(conversation))
  ipcMain.handle('addMessageToConversation', (_, conversationId: string, message) => 
    addMessageToConversation(conversationId, message)
  )
  ipcMain.handle('deleteConversation', (_, id: string) => deleteConversation(id))
  ipcMain.handle('loadConversationsIndex', () => loadConversationsIndex())

  // RAG event handlers
  ipcMain.handle('rag:isAvailable', () => isRagAvailable())
  ipcMain.handle('rag:indexFolder', (_, folderPath: string) =>
    indexFolder(folderPath)
  )
  ipcMain.handle('rag:search', (_, query: string, topK?: number) =>
    searchRag(query, topK)
  )
  ipcMain.handle('rag:getStats', () => getRagStats())
  ipcMain.handle('rag:clear', () => clearRag())
  ipcMain.handle('rag:listFiles', () => listRagFiles())
  ipcMain.handle('rag:deleteFile', (_, filePath: string) => deleteRagFile(filePath))

  // Folder picker dialog
  ipcMain.handle('rag:selectFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select folder to index for RAG',
      buttonLabel: 'Index This Folder'
    })

    if (result.canceled) {
      return null
    }

    return result.filePaths[0]
  })

  // Get API key from environment
  ipcMain.handle('getApiKey', async () => getSecureApiKey())

  // Save API key securely
  ipcMain.handle('setApiKey', async (_evt, apiKey: string) => setSecureApiKey(apiKey))

  // Settings event handlers
  ipcMain.handle('getSettings', () => loadSettings())
  ipcMain.handle('updateSettings', (_evt, partial) => updateSettings(partial))

  // Files helpers
  ipcMain.handle('files:openPath', (_evt, filePath: string) => shell.openPath(filePath))
  ipcMain.handle('files:showInFolder', (_evt, filePath: string) => shell.showItemInFolder(filePath))
  ipcMain.handle('files:getFolderSize', (_evt, folderPath: string) => getFolderSize(folderPath))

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
