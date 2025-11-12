import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAtom, useAtomValue, useSetAtom } from 'jotai'

import { fetchRagFilesAtom, fetchRagStatsAtom, ragFilesAtom, ragStatsAtom } from '@/stores/rag'
import { AppSettings } from '@shared/types'
import { DEFAULT_CONTEXT_CAP } from '@shared/constants'
import { formatBytes } from '@renderer/func'
import { CheckCircleOutline } from '@mui/icons-material'

import { InfoToast } from '../ui'
import { notify } from '@renderer/hooks/useNotification'
 

export const IndexerStats = () => {

    const [isIndexing, setIsIndexing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [ConfigCapBytes, setConfigCapBytes] = useState<number>(DEFAULT_CONTEXT_CAP)
    const [toastMessage, setToastMessage] = useState<string | null>(null)

    const setRagFiles = useSetAtom(ragFilesAtom)
    const triggerFetchFiles = useSetAtom(fetchRagFilesAtom)
    const [_, fetchStats] = useAtom(fetchRagStatsAtom)
    const stats = useAtomValue(ragStatsAtom)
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
        fetchStats()
        loadContextCap()
    }, [loadContextCap, fetchStats])

    useEffect(() => {
        if (files !== null) {
            fetchStats()
        }
    }, [files, fetchStats])

    const handleIndexFolder = async () => {
        try {
            setError(null)
            setIsIndexing(true)

            const selectedFolders = await window.rag.selectFolders()

            if (!selectedFolders || selectedFolders.length === 0) {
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
                const sizes = await Promise.all(
                    selectedFolders.map(async (f) => {
                        const size = await window.files.getFolderSize(f)
                        return Number.isFinite(size) ? size : 0
                    })
                )
                const selectedTotal = sizes.reduce((a, b) => a + b, 0)
                const projected = totalBytes + selectedTotal
                if (projected > ConfigCapBytes) {
                    setIsIndexing(false)
                    setError(`L'operació supera el límit de context (${formatBytes(ConfigCapBytes)}). Redueix les carpetes seleccionades o augmenta el límit a Configuració > Capacitats.`)
                    return
                }
            } catch (e) {
                console.error('Error calculant la mida de les carpetes:', e)
            }

            // index folders sequentially and aggregate results
            let totalFilesAgg = 0
            let totalChunksAgg = 0
            let failedFilesAgg: string[] = []
            for (const folderPath of selectedFolders) {
                const result = await window.rag.indexFolder(folderPath)
                totalFilesAgg += result.totalFiles
                totalChunksAgg += result.totalChunks
                if (Array.isArray(result.failedFiles) && result.failedFiles.length > 0) {
                    failedFilesAgg = failedFilesAgg.concat(result.failedFiles)
                }
            }

            setToastMessage(`S'han indexat ${totalFilesAgg} fitxers (${totalChunksAgg} chunks)`) 
            
            if (failedFilesAgg.length > 0) {
                setError(`Atenció: ${failedFilesAgg.length} fitxers no s'han pogut indexar`)
            }

            await notify('Indexat completat', `Arxius: ${totalFilesAgg} · Chunks: ${totalChunksAgg}${failedFilesAgg.length ? ` · Errors: ${failedFilesAgg.length}` : ''}`)

            await fetchStats()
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
            await fetchStats()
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
                <span className="font-semibold text-gray-900">Base de dades local de RAG</span>
                <p className="text-sm text-gray-600">Selecciona una carpeta per generar i actualitzar el context de RAG</p>
                <div className="mt-4">
                    <button
                        onClick={handleIndexFolder}
                        disabled={isIndexing || totalBytes >= ConfigCapBytes}
                        className={`inline-flex items-center px-3 py-1.5 font-medium rounded-md transition-colors ${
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
                <div className="mt-2 text-sm text-red-600">{error}</div>
            )}

            {stats && (
                <div className="mt-4 border-2 border-gray-200 rounded-md pt-4 p-3">
                    <div className="grid grid-cols-3 gap-2 text-gray-500">
                        <div className="text-center">
                            <div className="text-lg font-semibold text-gray-900">{stats.totalFiles}</div>
                            <span>Arxius</span>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-semibold text-gray-900">{stats.totalChunks}</div>
                            <span>Chunks</span>
                        </div>
                        <div className="text-center">
                            <div className="text-lg font-semibold text-gray-900">{stats.indexedFolders.length}</div>
                            <span>Carpetes</span>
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
                            <div className="mt-2 flex justify-between text-xs text-gray-500">
                                <span>{formatBytes(totalBytes)} / {formatBytes(ConfigCapBytes)}</span>
                                <span>{Math.floor(usedPercent)}%</span>
                            </div>
                        </div>
                    </div>
                    {stats && stats.totalChunks > 0 && (
                        <button
                            onClick={handleClearData}
                            disabled={isIndexing}
                            className="text-sm font-medium text-gray-600 hover:text-red-700 disabled:opacity-50"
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


