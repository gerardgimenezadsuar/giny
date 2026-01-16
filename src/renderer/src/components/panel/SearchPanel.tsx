import { useState, useCallback, useRef, useEffect } from 'react'
import { useAtom } from 'jotai'

import { Search, ContentCopy, FolderOpen, Close } from '@mui/icons-material'
import { RagSearchResult } from '@shared/types'
import { selectedCitationAtom } from '@/stores/rag'
import { docPanelActiveTabAtom } from '@/stores/app'
import { getLastFolder } from '@renderer/func'
import { highlightQueryInText } from '@renderer/lib/highlight'


const DEBOUNCE_MS = 300
const MIN_QUERY_LENGTH = 3
const RESULTS_PER_PAGE = 20

export const SearchPanel = () => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<RagSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTimeMs, setSearchTimeMs] = useState<number | null>(null)
  const [currentLimit, setCurrentLimit] = useState(RESULTS_PER_PAGE)
  const [hasMoreResults, setHasMoreResults] = useState(false)
  const [, setSelectedCitation] = useAtom(selectedCitationAtom)
  const [, setActiveTab] = useAtom(docPanelActiveTabAtom)
  const [expandedResult, setExpandedResult] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const performSearch = useCallback(async (searchQuery: string, limit: number = RESULTS_PER_PAGE, append: boolean = false) => {
    if (!searchQuery.trim()) return

    if (append) {
      setIsLoadingMore(true)
    } else {
      setIsSearching(true)
      setExpandedResult(null)
    }
    setError(null)
    setHasSearched(true)

    const startTime = performance.now()

    try {
      // Request one extra to check if there are more results
      const searchResults = await window.rag.search(searchQuery.trim(), limit + 1)
      const endTime = performance.now()

      const hasMore = searchResults.length > limit
      const resultsToShow = hasMore ? searchResults.slice(0, limit) : searchResults

      setSearchTimeMs(Math.round(endTime - startTime))
      setHasMoreResults(hasMore)
      setCurrentLimit(limit)

      if (append) {
        setResults(resultsToShow)
      } else {
        setResults(resultsToShow)
      }
    } catch (e: any) {
      setError(e?.message || 'Error en la cerca')
      setResults([])
      setSearchTimeMs(null)
      setHasMoreResults(false)
    } finally {
      setIsSearching(false)
      setIsLoadingMore(false)
    }
  }, [])

  const handleLoadMore = useCallback(() => {
    const newLimit = currentLimit + RESULTS_PER_PAGE
    performSearch(query, newLimit, true)
  }, [query, currentLimit, performSearch])

  // Debounced auto-search when query changes
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    if (query.trim().length >= MIN_QUERY_LENGTH) {
      debounceRef.current = setTimeout(() => {
        performSearch(query)
      }, DEBOUNCE_MS)
    }

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [query, performSearch])

  const handleSearch = useCallback(() => {
    if (!query.trim()) return
    // Cancel any pending debounced search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    performSearch(query)
  }, [query, performSearch])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }, [handleSearch])

  const handleClearSearch = useCallback(() => {
    setQuery('')
    setResults([])
    setHasSearched(false)
    setError(null)
    setExpandedResult(null)
    setSearchTimeMs(null)
    setCurrentLimit(RESULTS_PER_PAGE)
    setHasMoreResults(false)
    inputRef.current?.focus()
  }, [])

  const handleViewFragment = useCallback((result: RagSearchResult) => {
    setSelectedCitation({
      content: result.content,
      name: getLastFolder(result.filePath),
      chunkIndex: result.chunkIndex,
      similarity: result.similarity,
      index: `${result.filePath}#${result.chunkIndex}`
    })
    setActiveTab(1) // Switch to Fragments tab
  }, [setSelectedCitation, setActiveTab])

  const handleCopyContent = useCallback(async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
    } catch {}
  }, [])

  const handleOpenFile = useCallback(async (filePath: string) => {
    try {
      await window.files.openPath(filePath)
    } catch {}
  }, [])

  const toggleExpand = useCallback((index: number) => {
    setExpandedResult(prev => prev === index ? null : index)
  }, [])

  return (
    <div className="h-full flex flex-col min-h-0 py-2">
      {/* Search Input */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-md bg-gray-50 ring-1 ring-gray-200 focus-within:ring-blue-400 transition-colors">
            <Search className="ml-2 text-gray-400 !text-lg" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Cercar als documents indexats..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent border-0 outline-none text-sm text-gray-900 placeholder:text-gray-400 py-2 pr-2"
              aria-label="Cerca"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors mr-1"
              >
                <Close fontSize="small" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={!query.trim() || isSearching}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isSearching ? 'Cercant...' : 'Cercar'}
          </button>
        </div>
      </div>

      {/* Results Area */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {isSearching && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-blue-600"></div>
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        )}

        {!isSearching && !error && hasSearched && results.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-400 text-sm">Cap resultat trobat per "{query}"</p>
          </div>
        )}

        {!isSearching && !error && results.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500 mb-2">
              {results.length}{hasMoreResults ? '+' : ''} resultats trobats
              {searchTimeMs !== null && (
                <span className="text-gray-400"> · Cerca completada en {searchTimeMs}ms</span>
              )}
            </p>
            {results.map((result, index) => (
              <SearchResultCard
                key={`${result.filePath}-${result.chunkIndex}`}
                result={result}
                index={index}
                isExpanded={expandedResult === index}
                onToggleExpand={() => toggleExpand(index)}
                onViewFragment={() => handleViewFragment(result)}
                onCopy={() => handleCopyContent(result.content)}
                onOpenFile={() => handleOpenFile(result.filePath)}
                searchQuery={query}
              />
            ))}
            {hasMoreResults && (
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="w-full py-2 text-sm text-blue-600 hover:text-blue-700 font-medium border border-gray-200 rounded-lg hover:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {isLoadingMore ? 'Carregant...' : 'Carregar més resultats'}
              </button>
            )}
          </div>
        )}

        {!hasSearched && !isSearching && (
          <div className="text-center py-8">
            <Search className="text-gray-300 !text-4xl mb-2" />
            <p className="text-gray-400 text-sm">
              Cerca contingut als documents indexats
            </p>
            <p className="text-gray-300 text-xs mt-1">
              Utilitza paraules clau per trobar fragments rellevants
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

interface SearchResultCardProps {
  result: RagSearchResult
  index: number
  isExpanded: boolean
  onToggleExpand: () => void
  onViewFragment: () => void
  onCopy: () => void
  onOpenFile: () => void
  searchQuery: string
}

const SearchResultCard = ({
  result,
  index,
  isExpanded,
  onToggleExpand,
  onViewFragment,
  onCopy,
  onOpenFile,
  searchQuery
}: SearchResultCardProps) => {
  const fileName = getLastFolder(result.filePath)
  const preview = result.content.slice(0, 200).trim()
  const hasMore = result.content.length > 200
  const textToShow = isExpanded ? result.content : preview

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 hover:border-gray-300 transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-mono">#{index + 1}</span>
            <span className="text-sm font-medium text-gray-800 truncate">
              {fileName}
            </span>
            <span className="text-xs text-gray-400">
              chunk {result.chunkIndex}
            </span>
          </div>
          <div className="text-xs text-gray-400 truncate mt-0.5" title={result.filePath}>
            {result.filePath}
          </div>
        </div>
      </div>

      {/* Content Preview */}
      <div
        className="text-sm text-gray-600 bg-white border rounded p-2 cursor-pointer"
        onClick={onToggleExpand}
      >
        <pre className="whitespace-pre-wrap font-sans text-xs">
          {highlightQueryInText(textToShow, searchQuery)}
          {!isExpanded && hasMore && (
            <span className="text-blue-500 ml-1">... veure més</span>
          )}
        </pre>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 mt-2">
        <button
          type="button"
          onClick={onCopy}
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          title="Copiar contingut"
        >
          <ContentCopy fontSize="small" />
        </button>
        <button
          type="button"
          onClick={onOpenFile}
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          title="Obrir carpeta"
        >
          <FolderOpen fontSize="small" />
        </button>
        <button
          type="button"
          onClick={onViewFragment}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
        >
          Veure fragment
        </button>
      </div>
    </div>
  )
}
