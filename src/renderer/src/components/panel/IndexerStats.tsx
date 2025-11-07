import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'

import { fetchRagFilesAtom, ragFilesAtom } from '@/stores/rag'
import { RagStats, AppSettings } from '@shared/types'
import { DEFAULT_CONTEXT_CAP } from '@shared/constants'
import { formatBytes } from '@renderer/func'
import { CheckCircleOutline } from '@mui/icons-material'

import { InfoToast } from '../ui'
 

export const IndexerStats = () => {

    const [stats, setStats] = useState<RagStats | null>(null)
    const [isIndexing, setIsIndexing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [ConfigCapBytes, setConfigCapBytes] = useState<number>(DEFAULT_CONTEXT_CAP)
    const [toastMessage, setToastMessage] = useState<string | null>(null)

    const setRagFiles = useSetAtom(ragFilesAtom)
    const triggerFetchFiles = useSetAtom(fetchRagFilesAtom)
    const files = useAtomValue(ragFilesAtom)

    const totalBytes = useMemo(() => {
        if (!files || files.length === 0) return 0
        return files.reduce((sum, f) => sum + (typeof f.size === 'number' ? f.size : 0), 0)
    }, [files])

    const usedPercent = Math.min(100, (totalBytes / ConfigCapBytes) * 100)

    const loadContextCap = useCallback(async () => {
        try {
            const s: AppSettings = await window.settings.get()
            if (s?.ContextCapBytes && typeof s.ContextCapBytes === 'number') {
                setConfigCapBytes(s.ContextCapBytes)
            }
        } catch (e) {
            console.error('Error loading settings:', e)
        }
    }, [])

    useEffect(() => {
        loadStats()
        loadContextCap()
    }, [loadContextCap])

    const loadStats = async () => {
        try {
            const ragStats = await window.rag.getStats()
            setStats(ragStats)
        } catch (err) {
            console.error('Failed to load RAG stats:', err)
        }
    }

    const handleIndexFolder = async () => {
        try {
            setError(null)
            setIsIndexing(true)

            const folderPath = await window.rag.selectFolder()

            if (!folderPath) {
                setIsIndexing(false)
                return
            }

            if (totalBytes >= ConfigCapBytes) {
                setIsIndexing(false)
                setError(`Has assolit el límit de context (${formatBytes(ConfigCapBytes)}). Elimina dades o augmenta el límit a Configuració > Capacitats.`)
                return
            }

            // check capacity before indexing
            try {
                const folderSize = await window.files.getFolderSize(folderPath)
                const projected = totalBytes + (Number.isFinite(folderSize) ? folderSize : 0)
                if (projected > ConfigCapBytes) {
                    setIsIndexing(false)
                    setError(`L'operació supera el límit de context (${formatBytes(ConfigCapBytes)}). Redueix la carpeta o augmenta el límit a Configuració > Capacitats.`)
                    return
                }
            } catch (e) {
                console.error('Error calculant la mida de la carpeta:', e)
            }

            const apiKey = await window.api.getApiKey()
            if (!apiKey) {
                throw new Error("Clau d'API d'OpenAI no configurada. Configura-la a la pestanya General.")
            }
            // TODO: Canviar error a la nova forma d'indexació sense api key

            const result = await window.rag.indexFolder(folderPath, apiKey)
            setToastMessage(`S'han indexat ${result.totalFiles} fitxers (${result.totalChunks} chunks)`) 
            
            if (result.failedFiles.length > 0) {
                setError(`Atenció: ${result.failedFiles.length} fitxers no s'han pogut indexar`)
            }

            await loadStats()
            setRagFiles(null)
            triggerFetchFiles()
            setTimeout(() => setToastMessage(null), 3000)
        } catch (err) {
            console.error("Error indexing folder:", err)
            setError(err instanceof Error ? err.message : "Error en indexar la carpeta")
        } finally {
            setIsIndexing(false)
        }
    }

    const handleClearData = async () => {
        if (!confirm("Segur que vols eliminar totes les dades indexades?")) {
            return
        }
        try {
            setError(null)
            await window.rag.clear()
            await loadStats()
            setRagFiles(null)
            triggerFetchFiles()
        } catch (err) {
            console.error('Error clearing data:', err)
            setError(err instanceof Error ? err.message : "No s'han pogut eliminar les dade")
        }
    }

    return (
        <>
        <div className="p-2 pb-4">
            <div>
                <span className="text-sm font-semibold text-gray-900">Base de dades local de RAG</span>
                <p className="text-xs text-gray-600">Selecciona una carpeta per generar i actualitzar el context de RAG</p>
                <div className="mt-4">
                    <button
                        onClick={handleIndexFolder}
                        disabled={isIndexing || totalBytes >= ConfigCapBytes}
                        className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                            (isIndexing || totalBytes >= ConfigCapBytes)
                                ? 'bg-gray-100 text-gray-700'
                                : 'bg-blue-700 text-white hover:bg-blue-800'
                        }`}
                    >
                        {isIndexing ? 'Indexant…' : 'Indexar carpeta'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mt-2 text-xs text-red-600">{error}</div>
            )}

            {stats && (
                <div className="mt-4 border-2 border-gray-200 rounded-md pt-4 p-3">
                    <div className="grid grid-cols-3 gap-2">
                        <div className="text-center">
                            <div className="text-base font-semibold text-gray-900">{stats.totalFiles}</div>
                            <span className="text-xs text-gray-500">Arxius</span>
                        </div>
                        <div className="text-center">
                            <div className="text-base font-semibold text-gray-900">{stats.totalChunks}</div>
                            <span className="text-xs text-gray-500">Chunks</span>
                        </div>
                        <div className="text-center">
                            <div className="text-base font-semibold text-gray-900">{stats.indexedFolders.length}</div>
                            <span className="text-xs text-gray-500">Carpetes</span>
                        </div>
                    </div>
                </div>
            )}

            <div>
                <div className="flex items-center justify-between px-2">
                    <div className="w-[75%]">
                        <div className="mt-6">
                            <div className="h-4 bg-gray-200">
                                <div className="h-4 bg-blue-700" style={{ width: `${usedPercent}%` }} />
                            </div>
                            <div className="mt-2 flex justify-between text-[11px] text-gray-500">
                                <span>{formatBytes(totalBytes)} / {formatBytes(ConfigCapBytes)}</span>
                                <span>{Math.floor(usedPercent)}%</span>
                            </div>
                        </div>
                    </div>
                    {stats && stats.totalChunks > 0 && (
                        <button
                            onClick={handleClearData}
                            disabled={isIndexing}
                            className="text-xs font-medium text-gray-600 hover:text-red-700 disabled:opacity-50"
                        >
                            Eliminar dades
                        </button>
                    )}
                </div>
            </div>
        </div>
        {toastMessage && (
            <InfoToast
                message={toastMessage}
                icon={<CheckCircleOutline fontSize="small" className="text-green-600" />}
            />
        )}
        </>
    )
}


