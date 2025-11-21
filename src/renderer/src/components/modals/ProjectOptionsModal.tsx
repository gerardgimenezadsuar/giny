import { useRef, useState } from 'react'
import { useAtom } from 'jotai'
import { useClickOutside } from '../../hooks/useClickOutside'
import { useAnchoredPosition } from '../../hooks/useAnchoredPosition'
import { deleteProjectAtom, renameProjectAtom } from '../../stores/projects'

interface ProjectSummary {
	id: string
	name: string
}

interface ProjectOptionsModalProps {
	isOpen: boolean
	onClose: () => void
	project: ProjectSummary | null
	anchorElement?: HTMLElement | null
}

export const ProjectOptionsModal = ({
	isOpen,
	onClose,
	project,
	anchorElement
}: ProjectOptionsModalProps) => {

	const [isRenaming, setIsRenaming] = useState(false)
	const [newName, setNewName] = useState(project?.name ?? '')
	const modalRef = useRef<HTMLDivElement>(null)
	const [, deleteProject] = useAtom(deleteProjectAtom)
	const [, renameProject] = useAtom(renameProjectAtom)

	useClickOutside(modalRef, isOpen, () => {
		setIsRenaming(false)
		onClose()
	})

	const position = useAnchoredPosition(anchorElement, { placement: 'right' })

	if (!isOpen) return null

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
							value={newName}
							onChange={(e) => setNewName(e.target.value)}
							className="w-full p-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
							placeholder="Nou nom"
						/>
						<div className="flex items-center justify-center gap-2">
							<button
								onClick={() => setIsRenaming(false)}
								className="px-2 py-1 text-gray-600 hover:text-gray-800"
							>
								Cancelar
							</button>
							<button
								onClick={async () => {
									if (!project) return
									const name = (newName || '').trim()
									if (!name) return
									await renameProject(project.id, name)
									setIsRenaming(false)
									onClose()
								}}
								className="px-2 py-1 text-white font-medium bg-blue-700 rounded hover:bg-blue-800"
							>
								Guardar
							</button>
						</div>
					</div>
				) : (
					<div className="panel-list">
						<div
							className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
							onClick={() => setIsRenaming(true)}
						>
							<span className="text-gray-700 font-medium">Renombrar</span>
						</div>
                        <div
                            className="flex items-center px-3 py-2 hover:bg-red-50 cursor-pointer transition-colors"
                            onClick={async () => {
                                if (!project) return
                                if (window.confirm('Estàs segur que vols eliminar el projecte?')) {
                                    await deleteProject(project.id)
                                }
                                onClose()
                            }}
                        >
							<span className="text-red-600 font-medium">Eliminar</span>
						</div>
					</div>
				)}
			</div>
		</div>
	)
}


