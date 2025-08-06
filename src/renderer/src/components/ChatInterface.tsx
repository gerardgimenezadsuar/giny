import { useState } from "react"
import { useAtom, useAtomValue } from 'jotai'
import { ChatHeader, ConversationArea, InputChat, DocPanel, InfoHeader } from "@/components/ui"
import { currentConversationAtom, sendUserMessageAtom, isSavingConversationAtom } from '@/stores/conversations'

export const ChatInterface = () => {

    const [documentPanelOpen, setDocumentPanelOpen] = useState(false)
    const currentConversation = useAtomValue(currentConversationAtom)
    const isSaving = useAtomValue(isSavingConversationAtom)

    const toggleDocumentPanel = () => {
        setDocumentPanelOpen(!documentPanelOpen)
    }

    return (
        <div className="flex h-full bg-gray-50">
            <div className={`flex flex-col ${documentPanelOpen ? 'w-2/3' : 'w-full'} transition-all duration-300`}>
                <InfoHeader />
                <ChatHeader
                    documentPanelOpen={documentPanelOpen}
                    onToggleDocumentPanel={toggleDocumentPanel}
                />
                <ConversationArea />
                {currentConversation && (
                    <InputChat />
                )}
            </div>
            {documentPanelOpen && (
                <DocPanel onClose={toggleDocumentPanel} />
            )}
        </div>
    )
}