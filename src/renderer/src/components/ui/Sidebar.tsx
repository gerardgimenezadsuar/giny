import { AddCircleOutline, KeyboardArrowLeft, KeyboardArrowRight, Search } from "@mui/icons-material"
import { InputSearch } from "./InputSearc"

interface SidebarProps {
    isOpen: boolean
    onToggle: () => void
}

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {

    return (
        <aside className={`
            h-full bg-gray-100 text-gray-800 transition-all duration-300 ease-in-out border-r border-gray-200
            ${isOpen ? 'w-[250px]' : 'w-[80px]'}
        `}>
            <div className="flex items-center justify-between p-4">
                {isOpen && (
                    <span className="text-lg font-bold pl-2 text-blue-700">Admin XAT</span>
                )}
                <button
                    onClick={onToggle}
                    className={`p-1 hover:bg-gray-200 rounded-xl transition-colors ${!isOpen && 'mx-auto'}`}
                    aria-label={isOpen ? "Amagar" : "Mostrar"}
                >
                    {isOpen ? <KeyboardArrowLeft /> : <KeyboardArrowRight />}
                </button>
            </div>
            
            <div className="p-4">
                <button
                    className={`
                        w-full py-2 px-3 text-sm font-medium transition-colors flex items-center rounded-md
                        ${isOpen 
                            ? 'text-gray-100 bg-blue-700 border border-gray-300 hover:bg-blue-800' 
                            : 'text-blue-700 bg-transparent border-transparent hover:text-blue-900'
                        }
                    `}
                >
                    <AddCircleOutline className="w-4 h-4 mr-2" />
                    {isOpen && "Nova Conversa"}
                </button>
            </div>
            {isOpen && <InputSearch/>}
        </aside>
    )
}