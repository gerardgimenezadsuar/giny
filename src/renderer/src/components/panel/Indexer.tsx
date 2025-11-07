import { useEffect, useState } from 'react'

import { IndexerExplorerHeader } from './IndexerExplorerHeader'
import { IndexedFoldersList } from './IndexedFoldersList'
import { IndexerStats } from './IndexerStats'


export const Indexer = () => {
  
  const [isAvailable, setIsAvailable] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    checkAvailability()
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


  if (!isAvailable) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-gray-400">RAG no disponible de moment.</p>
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