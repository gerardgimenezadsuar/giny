import { Search } from '@mui/icons-material'


type Props = {
    query: string
    onQueryChange: (value: string) => void
}

export const IndexerExplorerHeader = ({ query, onQueryChange }: Props) => {

    return (
        <div className="sticky top-0 z-10 -mx-4 px-4 pt-2 bg-white border-t border-gray-100">
            <div className="py-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex-1 min-w-0">
                    <div className="group relative">
                        <div className="flex items-center gap-2 rounded-md bg-gray-50 ring-1 ring-gray-100 group-hover:ring-gray-200 focus-within:ring-blue-700 transition-colors">
                            <Search className="ml-2 text-gray-500 !text-[16px]" />
                            <input
                                type="text"
                                placeholder="Cercar…"
                                className="w-full bg-transparent border-0 outline-none text-xs text-gray-900 placeholder:text-gray-400 py-1.5 pr-2"
                                aria-label="Cercar"
                                value={query}
                                onChange={(e) => onQueryChange(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

            </div>
        </div>
    )
}


