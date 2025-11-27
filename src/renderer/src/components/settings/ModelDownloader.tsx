import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSetAtom } from 'jotai'

import { Cancel, CheckCircleOutline, CloudDownload, FolderOpen } from '@mui/icons-material'
import { ModelDownloadProgress } from '@shared/types'
import { formatBytes, splitPathFromFileName } from '@/func'
import { fetchAvailableModelsAtom } from '@/stores/models'


type PresetId = 'salamandra-2b-q8' | 'salamandra-7b-q8' | 'salamandra-7b-q2'

const PRESETS: {
    id: PresetId
    title: string
    url: string
    fileName: string
    size: string
    notes: string
    bestFor: string
}[] = [
    {
        id: 'salamandra-2b-q8',
        title: 'Salamandra 2B Instruct · Q8',
        url: 'https://huggingface.co/tensorblock/salamandra-2b-instruct-GGUF/resolve/main/salamandra-2b-instruct-Q8_0.gguf',
        fileName: 'salamandra-2b-instruct-Q8_0.gguf',
        size: '~2.4 GB',
        notes: 'Lleuger i ràpid per CPU modestes.',
        bestFor: 'Portàtils i proves ràpides'
    },
    {
        id: 'salamandra-7b-q8',
        title: 'Salamandra 7B Instruct · Q8',
        url: 'https://huggingface.co/tensorblock/salamandra-7b-instruct-GGUF/resolve/main/salamandra-7b-instruct-Q8_0.gguf',
        fileName: 'salamandra-7b-instruct-Q8_0.gguf',
        size: '~8.3 GB',
        notes: 'Respostes més sòlides, cal més memòria.',
        bestFor: '+16 GB RAM'
    },
    {
        id: 'salamandra-7b-q2',
        title: 'Salamandra 7B Instruct · Q2',
        url: 'https://huggingface.co/tensorblock/salamandra-7b-instruct-GGUF/resolve/main/salamandra-7b-instruct-Q2_K.gguf',
        fileName: 'salamandra-7b-instruct-Q2_K.gguf',
        size: '~3.3 GB',
        notes: 'Més lleuger i ràpid, cal menys memòria.',
        bestFor: 'CPU mitjanes'
    }
]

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

    const [url, setUrl] = useState<string>(PRESETS[0].url)
    const [fileName, setFileName] = useState<string>(deriveFileName(PRESETS[0].url))
    const [progress, setProgress] = useState<ModelDownloadProgress | null>(null)
    const [status, setStatus] = useState<'idle' | 'downloading' | 'success' | 'error'>('idle')
    const [error, setError] = useState<string | null>(null)
    const [savedPath, setSavedPath] = useState<string | null>(null)
    const [activeLabel, setActiveLabel] = useState<string | null>(null)
    const [advancedOpen, setAdvancedOpen] = useState<boolean>(false)
    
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

    const handlePreset = (presetId: PresetId) => {
        const preset = PRESETS.find((p) => p.id === presetId)
        if (!preset) return
        setAdvancedOpen(false)
        startDownload({ url: preset.url, fileName: preset.fileName, label: preset.title })
    }

    const handleCancel = async () => {
        try {
            await window.models.cancelDownload()
        } catch (err) {
            console.error('Error cancelling download:', err)
        }
    }

    const readyToDownload = url.trim().length > 0 && status !== 'downloading'
    const showOpenFolder = Boolean(savedPath && status === 'success')
    const friendlyPath = savedPath ? splitPathFromFileName(savedPath).name : null
    const downloadTitle = activeLabel || (progress?.fileName ?? fileName)

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-base font-semibold text-gray-900">Instal·lació ràpida de models GGUF</p>
                    <p className="text-sm text-gray-600">
                        Tria un model recomanat o proporciona el teu propi enllaç avançat.
                    </p>
                </div>
            </div>

            <div className="mt-4">
                <p className="text-sm font-medium text-gray-700 mb-2">Models recomanats</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
                    {PRESETS.map((preset) => (
                        <div
                            key={preset.id}
                            className="relative h-full rounded-lg border border-gray-200 p-4 bg-gradient-to-b from-gray-50 to-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col"
                        >
                            <div className="pr-16">
                                <p className="text-sm font-semibold text-gray-900 truncate">{preset.title}</p>
                                <p className="text-xs text-gray-600 mt-1 line-clamp-2 min-h-[32px]">{preset.notes}</p>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                                <span className="truncate">{preset.bestFor}</span>
                                <span className="text-gray-500">{preset.fileName}</span>
                            </div>
                            <div className="flex-1" />
                            <button
                                type="button"
                                onClick={() => handlePreset(preset.id)}
                                disabled={status === 'downloading'}
                                className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    status === 'downloading'
                                        ? 'bg-gray-100 text-gray-500'
                                        : 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm'
                                }`}
                            >
                                <CloudDownload fontSize="small" /> Instal·lar
                            </button>
                            <div className="absolute top-4 right-4 text-[11px] px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 leading-tight text-center">
                                {preset.size}
                            </div>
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
                                <span>Enllaç de Hugging Face</span>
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
                    </div>
                )}
            </div>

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

            {savedPath && status === 'success' && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-green-700">
                    <CheckCircleOutline fontSize="small" />
                    <span>
                        Model desat correctament{friendlyPath ? `: ${friendlyPath}` : ''}.
                    </span>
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
