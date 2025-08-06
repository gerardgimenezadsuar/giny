import { useState } from "react"
import { useAtom, useAtomValue } from 'jotai'
import { ChatHeader, ConversationArea, InputChat, DocPanel, InfoHeader } from "@/components/ui"
import { currentConversationAtom, sendUserMessageAtom, isSavingConversationAtom } from '@/stores/conversations'

export const ChatInterface = () => {

    const [documentPanelOpen, setDocumentPanelOpen] = useState(false)
    const currentConversation = useAtomValue(currentConversationAtom)
    const isSaving = useAtomValue(isSavingConversationAtom)
    const [, sendUserMessage] = useAtom(sendUserMessageAtom)

    const toggleDocumentPanel = () => {
        setDocumentPanelOpen(!documentPanelOpen)
    }

    const handleSendMessage = async (messageContent: string) => {
        if (messageContent.trim()) {
            await sendUserMessage(messageContent)
        }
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
                    <InputChat 
                        onSendMessage={handleSendMessage}
                        disabled={isSaving}
                    />
                )}
            </div>
            {documentPanelOpen && (
                <DocPanel onClose={toggleDocumentPanel} />
            )}
        </div>
    )
}