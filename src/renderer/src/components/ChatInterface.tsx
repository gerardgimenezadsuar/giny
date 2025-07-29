import { useState } from "react"
import { ChatHeader, ConversationArea, InputChat, DocPanel, InfoHeader } from "@/components/ui"

export const ChatInterface = () => {

    const [documentPanelOpen, setDocumentPanelOpen] = useState(false)
    const [chatName, setChatName] = useState("Nova conversa")

    const toggleDocumentPanel = () => {
        setDocumentPanelOpen(!documentPanelOpen)
    }

    return (
        <div className="flex h-full bg-gray-50">
            <div className={`flex flex-col ${documentPanelOpen ? 'w-2/3' : 'w-full'} transition-all duration-300`}>
                <InfoHeader />
                <ChatHeader 
                    chatName={chatName}
                    documentPanelOpen={documentPanelOpen}
                    onToggleDocumentPanel={toggleDocumentPanel}
                />
                <ConversationArea />
                <InputChat />
            </div>
            {documentPanelOpen && (
                <DocPanel onClose={toggleDocumentPanel} />
            )}
        </div>
    )
}