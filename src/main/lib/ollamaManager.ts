import { app, BrowserWindow } from 'electron'
import path from 'path'

type ElectronOllamaInstance = any
type ElectronOllamaCtor = new (options: { basePath: string }) => ElectronOllamaInstance

let ElectronOllamaClass: ElectronOllamaCtor | null = null
let ollamaInstance: ElectronOllamaInstance | null = null
let isOllamaStarting = false
let ollamaStartPromise: Promise<boolean> | null = null

const getElectronOllamaCtor = (): ElectronOllamaCtor => {
    if (ElectronOllamaClass) return ElectronOllamaClass

    try {
        // electron-vite suele externalizar dependencias y compilar a CJS; `require` existe en runtime.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('electron-ollama')

        const ctor =
            (mod && mod.ElectronOllama) ||
            (mod && mod.default && (mod.default.ElectronOllama || mod.default)) ||
            mod

        if (!ctor) {
            throw new Error('electron-ollama loaded but no constructor export was found')
        }

        ElectronOllamaClass = ctor as ElectronOllamaCtor
        return ElectronOllamaClass
    } catch (error: any) {
        const message = error?.message || String(error)
        const e = new Error(
            `Could not load 'electron-ollama'. ` +
            `Reinstall dependencies or disable Ollama embeded. Log: ${message}`
        )
        ;(e as any).code = 'ELECTRON_OLLAMA_MISSING'
        throw e
    }
}

// Get the path where Ollama binaries will be stored
const getOllamaBasePath = (): string => {
    return path.join(app.getPath('userData'), 'ollama')
}

// Initialize the Ollama instance
const getOllamaInstance = (): ElectronOllamaInstance => {
    if (!ollamaInstance) {
        const Ctor = getElectronOllamaCtor()
        ollamaInstance = new Ctor({
            basePath: getOllamaBasePath()
        })
    }
    return ollamaInstance
}

// Send progress updates to the renderer
const sendProgressToRenderer = (event: string, data: any) => {
    const windows = BrowserWindow.getAllWindows()
    windows.forEach(win => {
        if (!win.isDestroyed()) {
            win.webContents.send(event, data)
        }
    })
}

export interface OllamaSetupStatus {
    isInstalled: boolean
    isRunning: boolean
    version?: string
    error?: string
}

// Check if Ollama is installed and running
export const getOllamaStatus = async (): Promise<OllamaSetupStatus> => {
    try {
        const ollama = getOllamaInstance()
        const isRunning = await ollama.isRunning()
        
        if (isRunning) {
            // Try to get version from running instance
            try {
                const response = await fetch('http://localhost:11434/api/version')
                if (response.ok) {
                    const data = await response.json()
                    return { isInstalled: true, isRunning: true, version: data.version }
                }
            } catch {
                // Ignore version fetch error
            }
            return { isInstalled: true, isRunning: true }
        }
        
        // Check if binaries exist
        const metadata = await ollama.getMetadata('latest').catch(() => null)
        const isInstalled = metadata !== null
        
        return { isInstalled, isRunning: false }
    } catch (error: any) {
        return { 
            isInstalled: false, 
            isRunning: false, 
            error: error?.message || 'Failed to check Ollama status' 
        }
    }
}

// Download and install Ollama (called automatically on first run if enabled)
export const installOllama = async (
    onProgress?: (percent: number, message: string) => void
): Promise<boolean> => {
    try {
        const ollama = getOllamaInstance()
        
        sendProgressToRenderer('ollama:installStart', {})
        
        const metadata = await ollama.getMetadata('latest')
        
        // Download with progress reporting
        await ollama.download(metadata.version, undefined, {
            log: (percent: number, message: string) => {
                onProgress?.(percent, message)
                sendProgressToRenderer('ollama:installProgress', { percent, message })
            }
        })
        
        sendProgressToRenderer('ollama:installComplete', { version: metadata.version })
        return true
    } catch (error: any) {
        console.error('Failed to install Ollama:', error)
        sendProgressToRenderer('ollama:installError', { error: error?.message || 'Unknown error' })
        return false
    }
}

// Start the Ollama server
export const startOllamaServer = async (): Promise<boolean> => {
    // Prevent multiple simultaneous start attempts
    if (isOllamaStarting && ollamaStartPromise) {
        return ollamaStartPromise
    }
    
    isOllamaStarting = true
    ollamaStartPromise = (async () => {
        try {
            const ollama = getOllamaInstance()
            
            // Check if already running
            if (await ollama.isRunning()) {
                console.log('Ollama server is already running')
                return true
            }
            
            // Get metadata and start server
            const metadata = await ollama.getMetadata('latest')
            
            sendProgressToRenderer('ollama:serverStarting', {})
            
            await ollama.serve(metadata.version, {
                serverLog: (message: string) => {
                    console.log('[Ollama Server]', message)
                },
                downloadLog: (percent: number, message: string) => {
                    // In case binaries need to be downloaded
                    sendProgressToRenderer('ollama:installProgress', { percent, message })
                }
            })
            
            console.log('Ollama server started successfully')
            sendProgressToRenderer('ollama:serverStarted', {})
            return true
        } catch (error: any) {
            console.error('Failed to start Ollama server:', error)
            sendProgressToRenderer('ollama:serverError', { error: error?.message || 'Unknown error' })
            return false
        } finally {
            isOllamaStarting = false
            ollamaStartPromise = null
        }
    })()
    
    return ollamaStartPromise
}

// Stop the Ollama server
export const stopOllamaServer = async (): Promise<boolean> => {
    try {
        const ollama = getOllamaInstance()
        const server = ollama.getServer()
        if (server) {
            await server.stop()
            console.log('Ollama server stopped')
            return true
        }
        console.log('No Ollama server instance to stop')
        return true
    } catch (error: any) {
        console.error('Failed to stop Ollama server:', error)
        return false
    }
}

// Initialize Ollama on app start (downloads if needed, then starts server)
export const initializeOllama = async (
    autoStart: boolean = true
): Promise<OllamaSetupStatus> => {
    try {
        const ollama = getOllamaInstance()
        
        // Check if already running (maybe user has Ollama installed system-wide)
        if (await ollama.isRunning()) {
            console.log('Ollama is already running (possibly system-wide installation)')
            return { isInstalled: true, isRunning: true }
        }
        
        // Check if we need to download
        let metadata = await ollama.getMetadata('latest').catch(() => null)
        
        if (!metadata) {
            console.log('Ollama not found, downloading...')
            sendProgressToRenderer('ollama:needsInstall', {})
            
            // Download Ollama
            const installed = await installOllama()
            if (!installed) {
                return { 
                    isInstalled: false, 
                    isRunning: false, 
                    error: 'Failed to download Ollama' 
                }
            }
            
            metadata = await ollama.getMetadata('latest')
        }
        
        if (autoStart) {
            // Start the server
            const started = await startOllamaServer()
            return { 
                isInstalled: true, 
                isRunning: started, 
                version: metadata?.version,
                error: started ? undefined : 'Failed to start Ollama server'
            }
        }
        
        return { isInstalled: true, isRunning: false, version: metadata?.version }
    } catch (error: any) {
        console.error('Failed to initialize Ollama:', error)
        return { 
            isInstalled: false, 
            isRunning: false, 
            error: error?.message || 'Failed to initialize Ollama' 
        }
    }
}

// Cleanup on app quit
export const cleanupOllama = async (): Promise<void> => {
    try {
        await stopOllamaServer()
    } catch (error) {
        console.error('Error during Ollama cleanup:', error)
    }
}

