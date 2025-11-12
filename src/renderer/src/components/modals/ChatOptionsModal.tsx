import { useEffect, useRef, useState } from 'react'
import { useAtom } from 'jotai'
import { ConversationSummary } from '@shared/types'
import { pinConversationAtom, deleteConversationAtom, renameConversationAtom } from '../../stores/conversations'
import { useClickOutside } from '../../hooks/useClickOutside'
import { useAnchoredPosition } from '../../hooks/useAnchoredPosition'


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
	const modalRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		setNewTitle(conversation?.title || '')
	}, [conversation])

	useClickOutside(modalRef, isOpen, onClose)

	const position = useAnchoredPosition(anchorElement, { placement: 'right' })

	if (!isOpen) return null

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
		<div className="fixed inset-0 z-50">
			<div
				ref={modalRef}
				className="panel-base min-w-[120px] max-w-[150px]"
				style={position}
			>
				{isRenaming ? (
					<div className="space-y-3 p-2 text-sm">
						<input
							type="text"
							value={newTitle}
							onChange={(e) => setNewTitle(e.target.value)}
							className="w-full p-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
							placeholder="Nou títol"
						/>
						<div className="flex items-center justify-center gap-2">
							<button
								onClick={() => setIsRenaming(false)}
								className="px-2 py-1 text-gray-600 hover:text-gray-800"
							>
								Cancelar
							</button>
							<button
								onClick={handleConfirmRename}
								className="px-2 py-1 text-white font-medium bg-blue-700 
                                rounded hover:bg-blue-800"
							>
								Guardar
							</button>
						</div>
					</div>
				) : (
					<div className="panel-list">
						<div
							className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
							onClick={() => conversation && handlePinChat(conversation)}
						>
							<span className="text-gray-700 font-medium">
								{conversation?.isPinned ? 'Desmarcar' : 'Destacar'}
							</span>
						</div>
						<div
							className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
							onClick={() => conversation && setIsRenaming(true)}
						>
							<span className="text-gray-700 font-medium">Renombrar</span>
						</div>
						<div
							className="flex items-center px-3 py-2 hover:bg-red-50 cursor-pointer transition-colors"
							onClick={() => conversation && handleDeleteChat(conversation)}
						>
							<span className="text-red-600 font-medium">Eliminar</span>
						</div>
					</div>
				)}
			</div>
		</div>
	)
}
