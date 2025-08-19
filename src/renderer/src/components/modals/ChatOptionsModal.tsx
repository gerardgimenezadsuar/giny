import { FloatingModal } from '../ui/FloatingModal'
import { ConversationSummary } from '@shared/types'
import { useAtom } from 'jotai'
import { pinConversationAtom, deleteConversationAtom } from '../../stores/conversations'


interface ChatOptionsModalProps {
    isOpen: boolean
    onClose: () => void
    conversation: ConversationSummary | null
    anchorElement?: HTMLElement | null
}

export const ChatOptionsModal = ({ 
    isOpen, 
    onClose,
    conversation,
    anchorElement
}: ChatOptionsModalProps) => {

    const [, pinConversation] = useAtom(pinConversationAtom)
    const [, deleteConversation] = useAtom(deleteConversationAtom)

    const handlePinChat = async (conversation: ConversationSummary) => {
        const newPinStatus = !conversation.isPinned
        await pinConversation(conversation.id, newPinStatus)
        onClose()
    }

    const handleRenameChat = async (conversation: ConversationSummary) => {
        console.log('Renombrar chat: ', conversation)
        onClose()
    }

    const handleDeleteChat = async (conversation: ConversationSummary) => {
        if (window.confirm('Estàs segur que vols eliminar la conversa?')) {
            const success = await deleteConversation(conversation.id)
            if (!success) {
                console.error('Error eliminant la conversa')
                alert('Hi ha hagut un error eliminant la conversa')
            }
        }
        onClose()
    }

    return (
        <FloatingModal
            isOpen={isOpen}
            onClose={onClose}
            anchorElement={anchorElement}
            variant="compact"
        >
            <div className="space-y-0.5">
                <div
                    className="flex items-center p-2 border-b border-gray-300 rounded hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => conversation && handlePinChat(conversation)}
                >
                    <span className="text-xs text-gray-700">
                        {conversation?.isPinned ? 'Desmarcar' : 'Destacar'}
                    </span>
                </div>
                <div
                    className="flex items-center p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => conversation && handleRenameChat(conversation)}
                >
                    <span className="text-xs text-gray-700">Renombrar</span>
                </div>
                <div
                    className="flex items-center p-2 rounded hover:bg-red-50 cursor-pointer transition-colors"
                    onClick={() => conversation && handleDeleteChat(conversation)}
                >
                    <span className="text-xs text-red-600">Eliminar</span>
                </div>
            </div>
        </FloatingModal>
    )
}
