import { useAtom, useAtomValue } from 'jotai'
import { ChatHeader, ConversationArea, InputChat, DocPanel, InfoHeader } from "@/components/ui"
import { currentConversationAtom } from '@/stores/conversations'
import { docPanelOpenAtom } from '@renderer/stores/app'


export const ChatInterface = () => {

    const [documentPanelOpen, setDocumentPanelOpen] = useAtom(docPanelOpenAtom)
    const currentConversation = useAtomValue(currentConversationAtom)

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