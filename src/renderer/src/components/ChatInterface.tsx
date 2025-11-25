import { useRef } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { MIN_DOC_WIDTH, MIN_MAIN_WIDTH } from '@shared/constants'
import { currentConversationAtom } from '@/stores/conversations'
import { docPanelOpenAtom, docPanelWidthAtom } from '@/stores/app'

import { ChatHeader, ConversationArea, InputChat, DocPanel, InfoHeader } from "@/components/ui"


export const ChatInterface = () => {

    const [documentPanelOpen, setDocumentPanelOpen] = useAtom(docPanelOpenAtom)
    const [, setDocPanelWidth] = useAtom(docPanelWidthAtom)
    const docPanelWidth = useAtomValue(docPanelWidthAtom)
    const currentConversation = useAtomValue(currentConversationAtom)

    const mainRef = useRef<HTMLDivElement>(null)

    const toggleDocumentPanel = () => {
        const next = !documentPanelOpen
        setDocumentPanelOpen(next)
        if (next) {
            const containerWidth = mainRef.current?.getBoundingClientRect().width ?? 0
            if (containerWidth > 0 && docPanelWidth === 420) {
                const desired = Math.floor(containerWidth / 3)
                const min = MIN_DOC_WIDTH
                const max = Math.max(min, containerWidth - MIN_MAIN_WIDTH)
                const clamped = Math.min(Math.max(desired, min), max)
                setDocPanelWidth(clamped)
            }
        }
    }

    return (
        <div className="flex h-full bg-gray-50">
            <div ref={mainRef} className="flex-1 min-w-0 flex flex-col">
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
