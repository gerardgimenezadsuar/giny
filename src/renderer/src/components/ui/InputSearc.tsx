import { Search } from "@mui/icons-material"

interface InputSearchProps {
    value: string
    onChange: (value: string) => void
}

export const InputSearch = ({ value, onChange }: InputSearchProps) => {
    return (
        <div className="px-4 pb-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder="Buscar..."
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full pl-10 pr-3 py-2 text-sm bg-white border
                        border-gray-300 rounded-md focus:outline-none focus:ring-1 
                        focus:ring-gray-400 focus:border-gray-400 transition-all duration-100
                    `}
                />
            </div>
        </div>
    )
}