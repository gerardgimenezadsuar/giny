import { useEffect, useMemo, useRef, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { ConversationSummary } from '@shared/types'
import { pinConversationAtom, deleteConversationAtom, renameConversationAtom, setConversationProjectAtom } from '../../stores/conversations'
import { projectsIndexAtom } from '@/stores/projects'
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
	const [, setConversationProject] = useAtom(setConversationProjectAtom)
	const projects = useAtomValue(projectsIndexAtom)

	const [isRenaming, setIsRenaming] = useState(false)
	const [selectingProject, setSelectingProject] = useState(false)
	const [newTitle, setNewTitle] = useState('')
	const modalRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		setNewTitle(conversation?.title || '')
		setSelectingProject(false)
	}, [conversation])

	useEffect(() => {
		if (!isOpen) {
			setIsRenaming(false)
			setSelectingProject(false)
		}
	}, [isOpen])

	useClickOutside(modalRef, isOpen, onClose)

	const position = useAnchoredPosition(anchorElement, { placement: 'right' })

	const availableProjects = useMemo(() => {
		if (!conversation) return projects
		return projects
			.slice()
			.sort((a, b) => a.name.localeCompare(b.name))
	}, [projects, conversation])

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

	const handleAssignProject = async (projectId: string | null) => {
		if (!conversation) return
		await setConversationProject({ conversationId: conversation.id, projectId })
		setSelectingProject(false)
		onClose()
	}

	const canSelectProject = projects.length > 0
	const projectActionLabel = conversation?.projectId ? 'Canviar de projecte' : 'Afegir a un projecte'

	return (
		<div className="fixed inset-0 z-50">
			<div
				ref={modalRef}
				className="panel-base min-w-[150px] max-w-[210px]"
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
				) : selectingProject ? (
					<div className="space-y-2 p-2 text-sm">
						<div className="text-gray-600 font-medium">Assigna a un projecte</div>
						<div className="max-h-48 overflow-y-auto rounded-md border border-gray-100 divide-y divide-gray-100">
							{availableProjects.length === 0 ? (
								<div className="px-2 py-3 text-xs text-gray-400">No hi ha projectes</div>
							) : (
								availableProjects.map((project) => {
									const isCurrent = project.id === conversation?.projectId
									return (
										<button
											key={project.id}
											type="button"
											disabled={isCurrent}
											onClick={() => handleAssignProject(project.id)}
											className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-50 transition-colors ${isCurrent ? 'text-gray-400' : 'text-gray-700'}`}
										>
											<div className="flex items-center justify-between gap-3">
												<span className="truncate">{project.name}</span>
												{isCurrent && <span className="text-xs text-gray-400">Actual</span>}
											</div>
										</button>
									)
								})
							)}
						</div>
						<div className="flex items-center justify-end gap-2 text-xs">
							<button
								type="button"
								className="text-gray-500 hover:text-gray-700"
								onClick={() => setSelectingProject(false)}
							>
								Cancel·lar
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
						{canSelectProject && (
							<div
								className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
								onClick={() => setSelectingProject(true)}
							>
								<span className="text-gray-700 font-medium">{projectActionLabel}</span>
							</div>
						)}
						{conversation?.projectId && (
							<div
								className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
								onClick={() => handleAssignProject(null)}
							>
								<span className="text-gray-700 font-medium">Treure del projecte</span>
							</div>
						)}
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
