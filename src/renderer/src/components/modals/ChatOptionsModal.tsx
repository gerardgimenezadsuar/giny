import { FloatingModal } from '../ui/FloatingModal'
import { ConversationSummary } from '@shared/types'
import { useAtom } from 'jotai'
import { useEffect, useState } from 'react'
import { pinConversationAtom, deleteConversationAtom, renameConversationAtom } from '../../stores/conversations'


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
	const [, renameConversation] = useAtom(renameConversationAtom)

	const [isRenaming, setIsRenaming] = useState(false)
	const [newTitle, setNewTitle] = useState('')

	useEffect(() => {
		setNewTitle(conversation?.title || '')
	}, [conversation])

    const handlePinChat = async (conversation: ConversationSummary) => {
        const newPinStatus = !conversation.isPinned
        await pinConversation(conversation.id, newPinStatus)
        onClose()
    }

	const handleConfirmRename = async () => {
		if (!conversation) return
		const title = (newTitle || '').trim()
		if (!title) {
			return
		}
		if (title === conversation.title) {
			onClose()
			return
		}
		await renameConversation(conversation.id, title)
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
			{isRenaming ? (
				<div className="space-y-3 p-2">
					<input
						type="text"
						value={newTitle}
						onChange={(e) => setNewTitle(e.target.value)}
						className="w-full p-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
						placeholder="Nou títol"
					/>
					<div className="flex items-center justify-center gap-2">
						<button
							onClick={() => setIsRenaming(false)}
							className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
						>
							Cancelar
						</button>
						<button
							onClick={handleConfirmRename}
							className="px-2 py-1 text-xs text-white font-medium bg-blue-700 
                                rounded hover:bg-blue-800"
						>
							Guardar
						</button>
					</div>
				</div>
			) : (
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
						onClick={() => conversation && setIsRenaming(true)}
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
			)}
        </FloatingModal>
    )
}
