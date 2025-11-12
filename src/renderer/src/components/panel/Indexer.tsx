import { useEffect, useState } from 'react'

import { IndexerExplorerHeader } from './IndexerExplorerHeader'
import { IndexedFoldersList } from './IndexedFoldersList'
import { IndexerStats } from './IndexerStats'


export const Indexer = () => {
  
  const [isAvailable, setIsAvailable] = useState(false)
  const [checking, setChecking] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    checkAvailability()
  }, [])

  const checkAvailability = async () => {
    try {
      setChecking(true)
      const available = await window.rag.isAvailable()
      setIsAvailable(available)
    } catch (err) {
      console.error('Failed to check RAG availability:', err)
      setIsAvailable(false)
    } finally {
      setChecking(false)
    }
  }


  if (checking) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-blue-600"></div>
      </div>
    )
  }

  if (!isAvailable) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-gray-400">RAG no disponible de moment.</p>
      </div>
    )
  }

  return (
    <>
      <IndexerStats/>
      <IndexerExplorerHeader
        query={query}
        onQueryChange={setQuery}
      />
      <IndexedFoldersList query={query} />
    </>
  )
}