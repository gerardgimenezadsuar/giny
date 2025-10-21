import { useState, useEffect } from 'react'
import { useSetAtom } from 'jotai'
import { fetchRagFilesAtom, ragFilesAtom } from '@/stores/rag'
import { RagStats } from '@shared/types'


export const RagSettings = () => {

  const [stats, setStats] = useState<RagStats | null>(null)
  const [isIndexing, setIsIndexing] = useState(false)
  const [indexingStatus, setIndexingStatus] = useState('')
  const [isAvailable, setIsAvailable] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setRagFiles = useSetAtom(ragFilesAtom)
  const triggerFetchFiles = useSetAtom(fetchRagFilesAtom)

  useEffect(() => {
    checkAvailability()
    loadStats()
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
      setIndexingStatus('Selecting folder...')

      const folderPath = await window.rag.selectFolder()

      if (!folderPath) {
        setIsIndexing(false)
        setIndexingStatus('')
        return
      }

      setIndexingStatus(`Indexing ${folderPath}...`)

      const apiKey = await window.api.getApiKey()
      if (!apiKey) {
        throw new Error('OpenAI API key not configured. Please set it in the General Settings tab.')
      }

      const result = await window.rag.indexFolder(folderPath, apiKey)
      setIndexingStatus(`Indexed ${result.totalFiles} files (${result.totalChunks} chunks)`) 

      if (result.failedFiles.length > 0) {
        setError(`Warning: ${result.failedFiles.length} files failed to index`)
      }

      await loadStats()
      setRagFiles(null)
      triggerFetchFiles()
      setTimeout(() => {
        setIndexingStatus('')
      }, 3000)

    } catch (err) {
      console.error('Error indexing folder:', err)
      setError(err instanceof Error ? err.message : 'Failed to index folder')
      setIndexingStatus('')
    } finally {
      setIsIndexing(false)
    }
  }

  const handleClearData = async () => {
    if (!confirm('Are you sure you want to clear all indexed data?')) {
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
      setError(err instanceof Error ? err.message : 'Failed to clear data')
    }
  }

  if (!isAvailable) {
    return (
      <p className="text-xs text-yellow-700 p-4">RAG module not available. Build the Rust module: <code className="px-1 rounded bg-gray-100">cd rust-rag && npm run build</code></p>
    )
  }

  return (
    <div className="space-y-2 p-4">
      <button
        onClick={handleIndexFolder}
        disabled={isIndexing}
        className={`w-full px-4 py-2 text-sm font-medium rounded-md transition-colors ${
          isIndexing
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : 'bg-gray-700 text-white hover:bg-gray-800'
        }`}
      >
        {isIndexing ? 'Indexant...' : 'Indexar carpeta'}
      </button>

      <button
        onClick={() => {}}
        disabled={true}
        className={`w-full text-xs font-medium text-gray-600 hover:text-gray-700 transition-colors bg-gray-100 hover:bg-gray-200 rounded-md py-2
          ${isIndexing ? 'opacity-50 pointer-events-none' : ''}`}
      >
        Veure documents indexats
      </button>

      {stats && (
        <div className="grid grid-cols-3 gap-6">
          <div className="text-center">
            <div className="font-semibold text-gray-900">{stats.totalFiles}</div>
            <div className="text-xs text-gray-500">Arxius</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-900">{stats.totalChunks}</div>
            <div className="text-xs text-gray-500">Chunks</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-gray-900">{stats.indexedFolders.length}</div>
            <span className="text-xs text-gray-500">Carpetes</span>
          </div>
        </div>
      )}

      {!isIndexing && indexingStatus && (
        <p className="text-xs text-gray-600">{indexingStatus}</p>
      )}

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      {stats && stats.totalChunks > 0 && (
        <div className="flex justify-end">
          <button
            onClick={handleClearData}
            disabled={isIndexing}
            className={`text-xs font-medium text-red-600 hover:text-red-700 transition-colors 
              ${isIndexing ? 'opacity-50 pointer-events-none' : ''}`}
          >
            Eliminar dades
          </button>
        </div>
      )}
    </div>
  )
}

