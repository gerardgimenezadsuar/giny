import { useEffect, useMemo, useState } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'

import { fetchRagFilesAtom, ragFilesAtom } from '@/stores/rag'
import { RagStats } from '@shared/types'
import { formatBytes } from '@renderer/func'


const SOFT_CAP_BYTES = 1 * 1024 * 1024 * 1024

export const Indexer = () => {
  
  const [stats, setStats] = useState<RagStats | null>(null)
  const [isIndexing, setIsIndexing] = useState(false)
  const [indexingStatus, setIndexingStatus] = useState('')
  const [isAvailable, setIsAvailable] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setRagFiles = useSetAtom(ragFilesAtom)
  const triggerFetchFiles = useSetAtom(fetchRagFilesAtom)
  const files = useAtomValue(ragFilesAtom)

  const totalBytes = useMemo(() => {
    if (!files || files.length === 0) return 0
    return files.reduce((sum, f) => sum + (typeof f.size === 'number' ? f.size : 0), 0)
  }, [files])

  const usedPercent = Math.min(100, (totalBytes / SOFT_CAP_BYTES) * 100)

  useEffect(() => {
    checkAvailability()
    loadStats()
    triggerFetchFiles()
  }, [])

  const checkAvailability = async () => {
    try {
      const available = await window.rag.isAvailable()
      setIsAvailable(available)
    } catch (err) {
      console.error('Failed to check RAG availability:', err)
      setIsAvailable(false)
    }
  }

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
      setIndexingStatus('Seleccionant carpeta...')

      const folderPath = await window.rag.selectFolder()

      if (!folderPath) {
        setIsIndexing(false)
        setIndexingStatus('')
        return
      }

      setIndexingStatus(`Indexant ${folderPath}...`)

      const apiKey = await window.api.getApiKey()
      if (!apiKey) {
        throw new Error("Clau d'API d'OpenAI no configurada. Configura-la a la pestanya General.")
      }

      const result = await window.rag.indexFolder(folderPath, apiKey)
      setIndexingStatus(`S'han indexat ${result.totalFiles} fitxers (${result.totalChunks} chunks)`) 

      if (result.failedFiles.length > 0) {
        setError(`Atenció: ${result.failedFiles.length} fitxers no s'han pogut indexar`)
      }

      await loadStats()
      setRagFiles(null)
      triggerFetchFiles()
      setTimeout(() => {
        setIndexingStatus('')
      }, 3000)
    } catch (err) {
      console.error("Error indexing folder:", err)
      setError(err instanceof Error ? err.message : "Error en indexar la carpeta")
      setIndexingStatus('')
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

  if (!isAvailable) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-gray-400">RAG no disponible de moment.</p>
      </div>
    )
  }

  return (
    <div className="p-2">
      <div>
        <span className="text-sm font-semibold text-gray-900">Indexar documents</span>
        <p className="text-xs text-gray-600">Selecciona una carpeta per generar i actualitzar el context de RAG</p>
        <div className="mt-2">
          <button
            onClick={handleIndexFolder}
            disabled={isIndexing}
            className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              isIndexing ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {isIndexing ? 'Indexant…' : 'Indexar carpeta'}
          </button>
        </div>
      </div>

      {indexingStatus && <div>{indexingStatus}</div>}
      {error && <div>{error}</div>}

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
                <span>{formatBytes(totalBytes)} / 1 GB</span>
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
  )
}