import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSetAtom } from 'jotai'

import { Cancel, CheckCircleOutline, CloudDownload, FolderOpen } from '@mui/icons-material'
import { ModelDownloadProgress } from '@shared/types'
import { formatBytes, splitPathFromFileName } from '@/func'
import { fetchAvailableModelsAtom } from '@/stores/models'

const deriveFileName = (url: string): string => {
    try {
        const parsed = new URL(url)
        const maybeName = parsed.pathname.split('/').pop()
        return maybeName || ''
    } catch {
        return ''
    }
}

type ModelDownloaderProps = {
    onDownloadSuccess?: () => Promise<void> | void
}

export const ModelDownloader = ({ onDownloadSuccess }: ModelDownloaderProps = {}) => {

    const fetchModels = useSetAtom(fetchAvailableModelsAtom)

    const [url, setUrl] = useState<string>('')
    const [fileName, setFileName] = useState<string>('')
    const [progress, setProgress] = useState<ModelDownloadProgress | null>(null)
    const [status, setStatus] = useState<'idle' | 'downloading' | 'success' | 'error'>('idle')
    const [error, setError] = useState<string | null>(null)
    const [savedPath, setSavedPath] = useState<string | null>(null)
    const [activeLabel, setActiveLabel] = useState<string | null>(null)
    const [advancedOpen, setAdvancedOpen] = useState<boolean>(false)
    const [managedProgress, setManagedProgress] = useState<{
        modelName: string
        status: string
        completed?: number
        total?: number
    } | null>(null)
    const [managedStatus, setManagedStatus] = useState<'idle' | 'pulling' | 'success' | 'error'>('idle')
    const [managedError, setManagedError] = useState<string | null>(null)
    const [activeManagedModel, setActiveManagedModel] = useState<string | null>(null)
    const [ramLimitGb, setRamLimitGb] = useState<number | null>(null)
    
    const successNotifiedRef = useRef(false)

    const notifyDownloadSuccess = useCallback(async () => {
        if (successNotifiedRef.current) return
        successNotifiedRef.current = true
        if (!onDownloadSuccess) return
        try {
            await onDownloadSuccess()
        } catch (err) {
            console.error('Error executing onDownloadSuccess callback:', err)
        }
    }, [onDownloadSuccess])

    useEffect(() => {
        const unsubscribe = window.models.onDownloadProgress?.(async (next) => {
            setProgress(next)
            if (next.status === 'completed') {
                setStatus('success')
                if (next.destPath) setSavedPath(next.destPath)
                try {
                    await fetchModels()
                } catch (err) {
                    console.error('Error fetching models after download:', err)
                }
                await notifyDownloadSuccess()
            } else if (next.status === 'error') {
                setStatus('error')
                setError(next.error || 'No s\'ha pogut descarregar el model')
            } else if (next.status === 'cancelled') {
                setStatus('idle')
                setError('Descàrrega cancel·lada')
            } else {
                setStatus('downloading')
            }
        })

        return () => {
            unsubscribe?.()
        }
    }, [fetchModels, notifyDownloadSuccess])

    useEffect(() => {
        const unsubscribe = window.ollama.onPullProgress?.(async (payload) => {
            if (!activeManagedModel || payload.modelName !== activeManagedModel) return
            setManagedProgress(payload)
            setManagedStatus('pulling')
        })

        return () => {
            unsubscribe?.()
        }
    }, [activeManagedModel, fetchModels, notifyDownloadSuccess])

    useEffect(() => {
        let isActive = true
        const loadRam = async () => {
            try {
                const ram = await window.system.getRam()
                if (!isActive) return
                const limit = Math.round((ram.total * 0.6) * 10) / 10
                setRamLimitGb(limit)
            } catch (err) {
                console.error('Error fetching RAM info:', err)
            }
        }
        loadRam()
        return () => {
            isActive = false
        }
    }, [])

    const progressPercent = useMemo(() => {
        if (!progress || !progress.total) return null
        return Math.min(100, Math.round((progress.downloaded / progress.total) * 100))
    }, [progress])

    const progressLabel = useMemo(() => {
        if (!progress) return null
        if (progress.total) {
            return `${formatBytes(progress.downloaded)} / ${formatBytes(progress.total)}`
        }
        if (progress.downloaded) return formatBytes(progress.downloaded)
        return null
    }, [progress])

    const resetState = () => {
        setProgress(null)
        setError(null)
        setSavedPath(null)
        setStatus('idle')
        setActiveLabel(null)
        setManagedProgress(null)
        setManagedError(null)
        setManagedStatus('idle')
        setActiveManagedModel(null)
        successNotifiedRef.current = false
    }

    const startDownload = async (payload: { url: string; fileName?: string; label?: string }) => {
        resetState()
        setStatus('downloading')
        const trimmedUrl = payload.url.trim()
        const trimmedFile = payload.fileName?.trim()
        const chosenLabel = payload.label || trimmedFile || deriveFileName(trimmedUrl)
        setActiveLabel(chosenLabel)
        setUrl(trimmedUrl)
        setFileName(trimmedFile || deriveFileName(trimmedUrl))
        try {
            const result = await window.models.downloadFromUrl(trimmedUrl, trimmedFile || undefined)
            setSavedPath(result.destPath)
            setStatus('success')
            await fetchModels()
            await notifyDownloadSuccess()
        } catch (err: any) {
            const msg = err?.message || 'No s\'ha pogut descarregar el model'
            setError(msg)
            setStatus(msg.toLowerCase().includes('cancel') ? 'idle' : 'error')
        }
    }

    const handleDownload = async () => {
        await startDownload({ url, fileName, label: fileName || deriveFileName(url) })
    }

    const startManagedPull = async (preset: (typeof MANAGED_PRESETS)[number]) => {
        resetState()
        setManagedStatus('pulling')
        setManagedError(null)
        setActiveManagedModel(preset.modelName)
        setActiveLabel(preset.title)
        try {
            const ok = await window.ollama.pullModel(preset.modelName)
            if (!ok) {
                throw new Error('No s\'ha pogut instal·lar el model gestionat. El servidor no ha confirmat la descàrrega.')
            }
            const models = await window.ollama.getModels()
            const found = models.some((model) => {
                if (model.name === preset.modelName) return true
                if (model.name?.startsWith(`${preset.modelName}:`)) return true
                return model.id === `ollama:${preset.modelName}`
            })
            if (!found) {
                throw new Error('La descàrrega ha acabat però el model no apareix a la biblioteca')
            }
            setManagedStatus('success')
            await fetchModels()
            await notifyDownloadSuccess()
        } catch (err: any) {
            setManagedStatus('error')
            setManagedError(err?.message || 'No s\'ha pogut instal·lar el model gestionat')
        }
    }

    const handleCancel = async () => {
        try {
            await window.models.cancelDownload()
        } catch (err) {
            console.error('Error cancelling download:', err)
        }
    }

    const busy = status === 'downloading' || managedStatus === 'pulling'
    const readyToDownload = url.trim().length > 0 && !busy
    const showOpenFolder = Boolean(savedPath && status === 'success')
    const friendlyPath = savedPath ? splitPathFromFileName(savedPath).name : null
    const downloadTitle = activeLabel || (progress?.fileName ?? fileName)
    const managedPercent = managedProgress?.total
        ? Math.min(100, Math.round(((managedProgress.completed || 0) / managedProgress.total) * 100))
        : null

    const installRemoteModel = async (model: { title: string; modelName: string }) => {
        const name = model.modelName
        const limitText = ramLimitGb ? `${ramLimitGb} GB` : '60% de la RAM'
        const ok = window.confirm(
            `Abans d'instal·lar: si el model supera ${limitText}, potser no podrà funcionar al teu equip.\n\nVols continuar amb ${name}?`
        )
        if (!ok) return
        await startManagedPull({
            id: 'salamandra-2b-managed',
            title: model.title,
            modelName: name,
            size: '',
            notes: '',
            bestFor: ''
        })
    }

    const REMOTE_MODELS: Array<{ id: string; title: string; modelName: string; description: string; sizeLabel: string }> = [
        {
            id: 'salamandra-7b-gguf',
            title: 'BSC-LT-salamandra-7b-instruct-gguf',
            modelName: 'fabriciocarraro/BSC-LT-salamandra-7b-instruct-gguf',
            description: 'Model de BSC en format GGUF gestionat.',
            sizeLabel: '4.5 GB'
        },
        {
            id: 'salamandra-2b-q8',
            title: 'salamandra-2b-instruct:Q8_0',
            modelName: 'hdnh2006/salamandra-2b-instruct:Q8_0',
            description: 'Model lleuger i ràpid per a equips domèstics.',
            sizeLabel: '2.4 GB'
        },
        {
            id: 'gemma3-12b-it-qat',
            title: 'Gemma 3 12B IT QAT',
            modelName: 'gemma3:12b-it-qat',
            description: 'Qualitat alta en català i castellà.',
            sizeLabel: '8.9 GB'
        },
        {
            id: 'gemma3-4b',
            title: 'Gemma 3 4B',
            modelName: 'gemma3:4b',
            description: 'Model equilibrat amb bon rendiment.',
            sizeLabel: '3.3 GB'
        },
        {
            id: 'lfm2-5-thinking',
            title: 'LFM 2.5 Thinking',
            modelName: 'lfm2.5-thinking:latest',
            description: 'Model orientat a raonament.',
            sizeLabel: '0.73 GB'
        },
        {
            id: 'qwen3-8b',
            title: 'Qwen 3 8B',
            modelName: 'qwen3:8b',
            description: 'Model multilingüe amb bon nivell de qualitat.',
            sizeLabel: '5.2 GB'
        }
    ]
    const [customManagedName, setCustomManagedName] = useState<string>('')

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-base font-semibold text-gray-900">Instal·lació ràpida de models</p>
                    <p className="text-sm text-gray-600">
                        Tria un model recomanat o proporciona el teu propi enllaç avançat.
                    </p>
                </div>
            </div>

            <div className="mt-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Models recomanats (catàleg)</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {REMOTE_MODELS.map((model) => (
                        <div
                            key={model.id}
                            className="rounded-lg border border-gray-200 p-4 bg-white shadow-sm flex flex-col"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">{model.title}</p>
                                    <p className="text-xs text-gray-600 line-clamp-2">{model.description}</p>
                                </div>
                                <span className="text-[11px] px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 h-6 inline-flex items-center whitespace-nowrap">
                                    {model.sizeLabel}
                                </span>
                            </div>
                            <div className="flex-1" />
                            <button
                                type="button"
                                onClick={() => installRemoteModel(model)}
                                disabled={busy}
                                className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    busy
                                        ? 'bg-gray-100 text-gray-500'
                                        : 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm'
                                }`}
                            >
                                <CloudDownload fontSize="small" /> Instal·lar
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="mt-6">
                <button
                    type="button"
                    onClick={() => setAdvancedOpen((v) => !v)}
                    className="text-sm font-medium text-gray-800 hover:text-blue-700 underline underline-offset-4"
                >
                    {advancedOpen ? 'Amagar mode avançat' : 'Mode avançat: enllaç personalitzat'}
                </button>

                {advancedOpen && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-sm text-gray-700">
                                <span>Enllaç directe</span>
                                <span className="text-xs text-gray-500">.gguf</span>
                            </div>
                            <input
                                type="url"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://huggingface.co/autor/model/resolve/main/model.gguf"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                            <p className="text-xs text-gray-500">Accepta URLs de resolve/… per descarregar directament el fitxer.</p>
                        </label>

                        <label className="flex flex-col gap-2">
                            <span className="text-sm text-gray-700">Nom d&apos;arxiu guardat</span>
                            <input
                                type="text"
                                value={fileName}
                                onChange={(e) => setFileName(e.target.value)}
                                placeholder="model.gguf"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                            <div className="flex items-center justify-between text-xs text-gray-500">
                                <span>Si no afegeixes extensió, s&apos;aplicarà .gguf automàticament.</span>
                                <button
                                    type="button"
                                    onClick={() => setFileName(deriveFileName(url))}
                                    className="text-blue-700 hover:text-blue-800"
                                >
                                    Autocompleta
                                </button>
                            </div>
                        </label>

                        <div className="sm:col-span-2 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={!readyToDownload}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium shadow-sm transition-colors ${
                                    readyToDownload
                                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                                        : 'bg-gray-200 text-gray-500'
                                }`}
                            >
                                <CloudDownload fontSize="small" /> Descarregar model personalitzat
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setUrl('')
                                    setFileName('')
                                    resetState()
                                }}
                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                                Netejar camps
                            </button>
                        </div>
                        <div className="sm:col-span-2 border-t border-gray-200 pt-4">
                            <p className="text-sm font-medium text-gray-700 mb-2">Instal·lació personalitzada (model gestionat)</p>
                            <p className="text-xs text-gray-500 mb-2">
                                Aquesta opció utilitza Ollama. Pots cercar models a la seva biblioteca.
                            </p>
                            <div className="flex flex-wrap gap-3 items-end">
                                <label className="flex-1 min-w-[220px]">
                                    <span className="text-xs text-gray-500">Nom del model</span>
                                    <input
                                        type="text"
                                        value={customManagedName}
                                        onChange={(e) => setCustomManagedName(e.target.value)}
                                        placeholder="ex: qwen3:8b"
                                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (!customManagedName.trim()) return
                                        await installRemoteModel({
                                            title: customManagedName.trim(),
                                            modelName: customManagedName.trim()
                                        })
                                    }}
                                    disabled={busy || !customManagedName.trim()}
                                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium shadow-sm transition-colors ${
                                        busy || !customManagedName.trim()
                                            ? 'bg-gray-200 text-gray-500'
                                            : 'bg-blue-700 text-white hover:bg-blue-800'
                                    }`}
                                >
                                    <CloudDownload fontSize="small" /> Instal·lar model gestionat
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.open('https://ollama.com/library', '_blank', 'noopener,noreferrer')}
                                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
                                >
                                    Obrir biblioteca d&apos;Ollama
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {managedStatus !== 'idle' && (
                <div className="mt-5">
                    <div className="flex items-center justify-between text-xs text-gray-700">
                        <span className="truncate">{activeLabel || managedProgress?.modelName}</span>
                        {managedPercent !== null ? (
                            <span>{managedPercent}%</span>
                        ) : (
                            <span>{managedProgress?.status || ''}</span>
                        )}
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                            className="h-2 bg-blue-600 transition-all"
                            style={{ width: `${managedPercent !== null ? managedPercent : managedStatus === 'pulling' ? 20 : 0}%` }}
                        />
                    </div>
                    {managedProgress?.status && (
                        <p className="mt-1 text-xs text-gray-500">{managedProgress.status}</p>
                    )}
                </div>
            )}

            {progress && (
                <div className="mt-5">
                    <div className="flex items-center justify-between text-xs text-gray-700">
                        <span className="truncate">{downloadTitle}</span>
                        {progressPercent !== null ? (
                            <span>{progressPercent}%</span>
                        ) : (
                            <span>{progressLabel || ''}</span>
                        )}
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                            className="h-2 bg-blue-600 transition-all"
                            style={{ width: `${progressPercent !== null ? progressPercent : status === 'downloading' ? 20 : 0}%` }}
                        />
                    </div>
                    {progressLabel && (
                        <p className="mt-1 text-xs text-gray-500">{progressLabel}</p>
                    )}
                </div>
            )}

            {error && (
                <div className="mt-3 text-sm text-red-600">{error}</div>
            )}
            {managedError && (
                <div className="mt-3 text-sm text-red-600">{managedError}</div>
            )}

            {savedPath && status === 'success' && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-green-700">
                    <CheckCircleOutline fontSize="small" />
                    <span>
                        Model desat correctament{friendlyPath ? `: ${friendlyPath}` : ''}.
                    </span>
                </div>
            )}
            {managedStatus === 'success' && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-green-700">
                    <CheckCircleOutline fontSize="small" />
                    <span>Model instal·lat correctament.</span>
                </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={status !== 'downloading'}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium border ${
                        status === 'downloading'
                            ? 'border-gray-300 text-gray-700 hover:bg-gray-50'
                            : 'border-gray-200 text-gray-400'
                    }`}
                >
                    <Cancel fontSize="small" /> Cancel·lar descàrrega
                </button>
                {showOpenFolder && (
                    <button
                        type="button"
                        onClick={() => savedPath && window.files.showInFolder(savedPath)}
                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                        <FolderOpen fontSize="small" /> Obrir a la carpeta
                    </button>
                )}
            </div>
        </div>
    )
}
