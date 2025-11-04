import { Refresh } from '@mui/icons-material'


interface IndexedDocsHeaderProps {
    searchQuery: string
    onSearchChange: (value: string) => void
    loading: boolean
    onRefresh: () => void
}

export const IndexedDocsHeader = ({ searchQuery, onSearchChange, loading, onRefresh }: IndexedDocsHeaderProps) => {
    return (
        <div className="sticky top-0 z-10 bg-white -mx-4 px-4 pt-2 pb-2 border-b border-gray-100">
            <div className="flex items-center gap-3">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Cercar…"
                    className="flex-1 px-2 py-1.5 text-xs text-gray-900 bg-transparent border-0 border-b-2 border-gray-300 focus:outline-none focus:ring-0 focus:border-blue-700 placeholder:text-gray-400 transition-all duration-150"
                    aria-label="Cercar documents"
                />
                <button
                    onClick={onRefresh}
                    className="ml-auto p-1.5 rounded-md text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                    disabled={loading}
                    title="Actualitzar llista"
                >
                    <Refresh fontSize="small" />
                </button>
            </div>
        </div>
    )
}