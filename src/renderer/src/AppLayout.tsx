import { useState } from "react"
import { Sidebar } from "./components/ui/Sidebar"

export const RootLayout = ({children}: {children: React.ReactNode}) => {
    
    const [sidebarOpen, setSidebarOpen] = useState(true)

    const toggleSidebar = () => {
        setSidebarOpen(!sidebarOpen)
    }

    return (
        <div className="flex h-screen bg-gray-100">
            <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
            <main className="flex-1 overflow-auto">
                {children}
            </main>
        </div>
    )
}