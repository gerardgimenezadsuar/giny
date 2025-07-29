import { Search } from "@mui/icons-material"


export const InputSearch = () => {
    return (
        <div className="px-4 pb-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder="Buscar..."
                    className={`w-full pl-10 pr-3 py-2 text-sm bg-gray-50 border 
                        border-gray-200 rounded-md focus:outline-none focus:ring-2 
                        focus:ring-blue-700 focus:border-transparent transition-all duration-100
                    `}
                />
            </div>
        </div>
    )
}