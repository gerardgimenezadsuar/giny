import { useEffect, useState } from 'react'
import { useAtom } from 'jotai'
import { CheckCircle, Error, Refresh, CloudDownload, PlayArrow, Stop, Download } from '@mui/icons-material'
import { SettingsToggle, SettingsInput } from '@/components/settings/SettingsUtilities'
import { 
    ollamaEnabledAtom, 
    ollamaConnectionAtom, 
    ollamaModelsAtom,
    checkOllamaConnectionAtom,
    fetchOllamaModelsAtom,
    fetchAvailableModelsAtom
} from '@/stores/models'
import { OllamaConnectionStatus, OllamaSetupStatus, Model } from '@shared/types'

const DEFAULT_OLLAMA_URL = 'http://localhost:11434'

export const OllamaSettings = () => {
    const [ollamaEnabled, setOllamaEnabled] = useAtom(ollamaEnabledAtom)
    const [ollamaConnection] = useAtom(ollamaConnectionAtom)
    const [ollamaModels] = useAtom(ollamaModelsAtom)
    const [, checkConnection] = useAtom(checkOllamaConnectionAtom)
    const [, fetchOllamaModels] = useAtom(fetchOllamaModelsAtom)
    const [, fetchAllModels] = useAtom(fetchAvailableModelsAtom)
    
    const [baseUrl, setBaseUrl] = useState<string>(DEFAULT_OLLAMA_URL)
    const [savedBaseUrl, setSavedBaseUrl] = useState<string>(DEFAULT_OLLAMA_URL)
    const [isChecking, setIsChecking] = useState<boolean>(false)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [pullModelName, setPullModelName] = useState<string>('')
    const [isPulling, setIsPulling] = useState<boolean>(false)
    const [pullProgress, setPullProgress] = useState<string>('')
    
    // Bundled Ollama state
    const [ollamaStatus, setOllamaStatus] = useState<OllamaSetupStatus | null>(null)
    const [isInstalling, setIsInstalling] = useState<boolean>(false)
    const [installProgress, setInstallProgress] = useState<{ percent: number; message: string } | null>(null)
    const [isStartingServer, setIsStartingServer] = useState<boolean>(false)
    const [isStoppingServer, setIsStoppingServer] = useState<boolean>(false)

    useEffect(() => {
        (async () => {
            try {
                const s = await window.settings.get()
                if (typeof s?.ollamaEnabled === 'boolean') {
                    setOllamaEnabled(s.ollamaEnabled)
                }
                if (s?.ollamaBaseUrl) {
                    setBaseUrl(s.ollamaBaseUrl)
                    setSavedBaseUrl(s.ollamaBaseUrl)
                }
                
                // Check bundled Ollama status
                if (s?.ollamaEnabled) {
                    const status = await window.ollama.getStatus()
                    setOllamaStatus(status)
                }
            } catch (e) {
                console.error('Error loading Ollama settings:', e)
            }
        })()
        
        // Set up event listeners for install progress
        const cleanupProgress = window.ollama.onInstallProgress((payload) => {
            setInstallProgress(payload)
        })
        const cleanupComplete = window.ollama.onInstallComplete(() => {
            setIsInstalling(false)
            setInstallProgress(null)
            // Refresh status
            window.ollama.getStatus().then(setOllamaStatus)
        })
        const cleanupError = window.ollama.onInstallError((payload) => {
            setIsInstalling(false)
            setInstallProgress(null)
            console.error('Ollama install error:', payload.error)
        })
        const cleanupServerStarted = window.ollama.onServerStarted(() => {
            setIsStartingServer(false)
            window.ollama.getStatus().then(setOllamaStatus)
            checkConnection()
            fetchOllamaModels()
        })
        const cleanupServerError = window.ollama.onServerError((payload) => {
            setIsStartingServer(false)
            console.error('Ollama server error:', payload.error)
        })
        
        return () => {
            cleanupProgress()
            cleanupComplete()
            cleanupError()
            cleanupServerStarted()
            cleanupServerError()
        }
    }, [setOllamaEnabled, checkConnection, fetchOllamaModels])

    const handleToggleOllama = async (enabled: boolean) => {
        setOllamaEnabled(enabled)
        try {
            await window.settings.update({ ollamaEnabled: enabled })
            if (enabled) {
                // Check status and auto-initialize if needed
                const status = await window.ollama.getStatus()
                setOllamaStatus(status)
                
                if (!status.isInstalled) {
                    // Prompt to install
                    // The user can click "Install Ollama" button
                } else if (!status.isRunning) {
                    // Auto-start server
                    await handleStartServer()
                } else {
                    await handleCheckConnection()
                }
            }
            // Refresh all models to include/exclude Ollama models
            await fetchAllModels()
        } catch (err) {
            console.error('Error saving ollamaEnabled:', err)
        }
    }
    
    const handleInstallOllama = async () => {
        setIsInstalling(true)
        setInstallProgress({ percent: 0, message: 'Starting download...' })
        try {
            const success = await window.ollama.install()
            if (success) {
                const status = await window.ollama.getStatus()
                setOllamaStatus(status)
                // Auto-start after install
                await handleStartServer()
            }
        } catch (err) {
            console.error('Error installing Ollama:', err)
        } finally {
            setIsInstalling(false)
            setInstallProgress(null)
        }
    }
    
    const handleStartServer = async () => {
        setIsStartingServer(true)
        try {
            await window.ollama.startServer()
            const status = await window.ollama.getStatus()
            setOllamaStatus(status)
            await checkConnection()
            await fetchOllamaModels()
            await fetchAllModels()
        } catch (err) {
            console.error('Error starting Ollama server:', err)
        } finally {
            setIsStartingServer(false)
        }
    }
    
    const handleStopServer = async () => {
        setIsStoppingServer(true)
        try {
            await window.ollama.stopServer()
            const status = await window.ollama.getStatus()
            setOllamaStatus(status)
        } catch (err) {
            console.error('Error stopping Ollama server:', err)
        } finally {
            setIsStoppingServer(false)
        }
    }
    
    const handleInitializeOllama = async () => {
        setIsStartingServer(true)
        try {
            const status = await window.ollama.initialize(true)
            setOllamaStatus(status)
            if (status.isRunning) {
                await checkConnection()
                await fetchOllamaModels()
                await fetchAllModels()
            }
        } catch (err) {
            console.error('Error initializing Ollama:', err)
        } finally {
            setIsStartingServer(false)
        }
    }

    const handleSaveBaseUrl = async () => {
        setIsSaving(true)
        try {
            await window.settings.update({ ollamaBaseUrl: baseUrl })
            setSavedBaseUrl(baseUrl)
            // Re-check connection with new URL
            await handleCheckConnection()
        } catch (err) {
            console.error('Error saving Ollama base URL:', err)
        } finally {
            setIsSaving(false)
        }
    }

    const handleCheckConnection = async () => {
        setIsChecking(true)
        try {
            await checkConnection()
            await fetchOllamaModels()
        } finally {
            setIsChecking(false)
        }
    }

    const handlePullModel = async () => {
        if (!pullModelName.trim()) return
        
        setIsPulling(true)
        setPullProgress('Starting download...')
        
        const cleanup = window.ollama.onPullProgress((payload) => {
            if (payload.modelName === pullModelName) {
                if (payload.completed && payload.total) {
                    const percent = Math.round((payload.completed / payload.total) * 100)
                    setPullProgress(`${payload.status}: ${percent}%`)
                } else {
                    setPullProgress(payload.status)
                }
            }
        })
        
        try {
            const success = await window.ollama.pullModel(pullModelName.trim())
            if (success) {
                setPullProgress('Model downloaded successfully!')
                setPullModelName('')
                // Refresh models list
                await fetchOllamaModels()
                await fetchAllModels()
            } else {
                setPullProgress('Failed to download model')
            }
        } catch (err: any) {
            setPullProgress(`Error: ${err?.message || 'Unknown error'}`)
        } finally {
            cleanup()
            setIsPulling(false)
            // Clear progress after a delay
            setTimeout(() => setPullProgress(''), 5000)
        }
    }

    const renderConnectionStatus = (status: OllamaConnectionStatus | null) => {
        if (!status) return null
        
        if (status.connected) {
            return (
                <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle fontSize="small" />
                    <span>Connected {status.version ? `(v${status.version})` : ''}</span>
                </div>
            )
        }
        
        return (
            <div className="flex items-center gap-2 text-red-600">
                <Error fontSize="small" />
                <span>{status.error || 'Not connected'}</span>
            </div>
        )
    }
    
    const renderOllamaSetupStatus = () => {
        if (!ollamaStatus) {
            return (
                <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Checking Ollama status...</p>
                </div>
            )
        }
        
        // Not installed - show install button
        if (!ollamaStatus.isInstalled) {
            return (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900 mb-2">Ollama Not Installed</h4>
                    <p className="text-sm text-blue-700 mb-3">
                        Ollama needs to be downloaded to run AI models locally. This is a one-time download (~100MB).
                    </p>
                    {isInstalling ? (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-blue-700">
                                <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                                <span>{installProgress?.message || 'Installing...'}</span>
                            </div>
                            {installProgress && (
                                <div className="w-full bg-blue-200 rounded-full h-2">
                                    <div 
                                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${installProgress.percent}%` }}
                                    />
                                </div>
                            )}
                        </div>
                    ) : (
                        <button
                            onClick={handleInstallOllama}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Download fontSize="small" />
                            Install Ollama
                        </button>
                    )}
                </div>
            )
        }
        
        // Installed but not running - show start button
        if (!ollamaStatus.isRunning) {
            return (
                <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <h4 className="font-medium text-yellow-900 mb-2">Ollama Server Stopped</h4>
                    <p className="text-sm text-yellow-700 mb-3">
                        The Ollama server is not running. Start it to use Ollama models.
                    </p>
                    <button
                        onClick={handleStartServer}
                        disabled={isStartingServer}
                        className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
                    >
                        {isStartingServer ? (
                            <>
                                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                                Starting...
                            </>
                        ) : (
                            <>
                                <PlayArrow fontSize="small" />
                                Start Server
                            </>
                        )}
                    </button>
                </div>
            )
        }
        
        // Running - show status and stop button
        return (
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-medium text-green-900 flex items-center gap-2">
                            <CheckCircle fontSize="small" />
                            Ollama Running
                        </h4>
                        <p className="text-sm text-green-700 mt-1">
                            {ollamaStatus.version ? `Version ${ollamaStatus.version}` : 'Server is active'}
                        </p>
                    </div>
                    <button
                        onClick={handleStopServer}
                        disabled={isStoppingServer}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
                    >
                        {isStoppingServer ? (
                            <>
                                <div className="animate-spin h-3 w-3 border-2 border-green-600 border-t-transparent rounded-full" />
                                Stopping...
                            </>
                        ) : (
                            <>
                                <Stop fontSize="small" />
                                Stop
                            </>
                        )}
                    </button>
                </div>
            </div>
        )
    }

    const renderOllamaModels = (models: Model[]) => {
        if (models.length === 0) {
            return (
                <p className="text-gray-500 text-sm">
                    No models found. Pull a model using the form above or run{' '}
                    <code className="bg-gray-100 px-1 rounded">ollama pull mistral</code> in terminal.
                </p>
            )
        }
        
        return (
            <div className="space-y-2">
                {models.map((model) => (
                    <div 
                        key={model.id} 
                        className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
                    >
                        <div>
                            <span className="font-medium">{model.name}</span>
                            {model.size && (
                                <span className="text-gray-500 text-sm ml-2">
                                    ({model.size} GB)
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
                <SettingsToggle
                    label="Enable Ollama"
                    checked={ollamaEnabled}
                    onChange={handleToggleOllama}
                    description="Use Ollama for running models with vision support and more"
                />
            </div>

            {ollamaEnabled && (
                <>
                    <div className="my-4 border-b border-gray-200" />
                    
                    {/* Bundled Ollama Status */}
                    <div>
                        <h4 className="font-medium text-gray-900 mb-3">Ollama Status</h4>
                        {renderOllamaSetupStatus()}
                    </div>
                    
                    {ollamaStatus?.isRunning && (
                        <>
                            <div className="my-4 border-b border-gray-200" />
                            
                            {/* Connection Status */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="font-medium text-gray-900">API Connection</h4>
                                    <div className="mt-1">
                                        {renderConnectionStatus(ollamaConnection)}
                                    </div>
                                </div>
                                <button
                                    onClick={handleCheckConnection}
                                    disabled={isChecking}
                                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <Refresh className={isChecking ? 'animate-spin' : ''} fontSize="small" />
                                    {isChecking ? 'Checking...' : 'Refresh'}
                                </button>
                            </div>
                        </>
                    )}

                    <div className="my-4 border-b border-gray-200" />

                    {/* Advanced: Base URL Setting (collapsed by default) */}
                    <details className="group">
                        <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
                            Advanced Settings
                        </summary>
                        <div className="mt-3 grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
                            <SettingsInput
                                label="Ollama Server URL"
                                value={baseUrl}
                                onChange={setBaseUrl}
                                description="Override the default Ollama URL (only if using external Ollama)"
                                placeholder={DEFAULT_OLLAMA_URL}
                                showSaveButton
                                saveDisabled={isSaving || baseUrl === savedBaseUrl}
                                saveLabel={isSaving ? 'Saving...' : 'Save'}
                                onSave={handleSaveBaseUrl}
                            />
                        </div>
                    </details>

                    <div className="my-4 border-b border-gray-200" />

                    {/* Pull Model */}
                    <div>
                        <h4 className="font-medium text-gray-900 mb-2">Download Model from Ollama</h4>
                        <p className="text-sm text-gray-500 mb-3">
                            Enter a model name to download from Ollama's library (e.g., mistral, llama3.2, ministral)
                        </p>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={pullModelName}
                                onChange={(e) => setPullModelName(e.target.value)}
                                placeholder="e.g., mistral, llama3.2:3b, ministral"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={isPulling}
                            />
                            <button
                                onClick={handlePullModel}
                                disabled={isPulling || !pullModelName.trim()}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <CloudDownload fontSize="small" />
                                {isPulling ? 'Downloading...' : 'Pull'}
                            </button>
                        </div>
                        {pullProgress && (
                            <p className={`mt-2 text-sm ${pullProgress.includes('Error') || pullProgress.includes('Failed') ? 'text-red-600' : 'text-gray-600'}`}>
                                {pullProgress}
                            </p>
                        )}
                    </div>

                    <div className="my-4 border-b border-gray-200" />

                    {/* Available Models */}
                    <div>
                        <h4 className="font-medium text-gray-900 mb-3">Available Ollama Models</h4>
                        {renderOllamaModels(ollamaModels)}
                    </div>
                </>
            )}
        </div>
    )
}

