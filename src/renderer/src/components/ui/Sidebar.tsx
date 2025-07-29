import { KeyboardArrowLeft, KeyboardArrowRight } from "@mui/icons-material"

interface SidebarProps {
    isOpen: boolean
    onToggle: () => void
}

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {

    return (
        <aside className={`
            h-full bg-gray-800 text-white transition-all duration-300 ease-in-out
            ${isOpen ? 'w-[250px]' : 'w-[60px]'}
        `}>
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
                {isOpen && (
                    <h2 className="text-lg font-semibold">Xat Admin</h2>
                )}
                <button
                    onClick={onToggle}
                    className="p-1 hover:bg-gray-700 rounded transition-colors"
                    aria-label={isOpen ? "Amagar" : "Mostrar"}
                >
                    {isOpen ? <KeyboardArrowLeft /> : <KeyboardArrowRight />}
                </button>
            </div>
        </aside>
    )
}