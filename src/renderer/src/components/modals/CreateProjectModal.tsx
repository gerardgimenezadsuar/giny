import { useRef, useState } from 'react'
import { useAtom } from 'jotai'
import { useClickOutside } from '../../hooks/useClickOutside'
import { useAnchoredPosition } from '../../hooks/useAnchoredPosition'
import { createProjectAtom } from '../../stores/projects'

interface CreateProjectModalProps {
	isOpen: boolean
	onClose: () => void
	anchorElement?: HTMLElement | null
}

export const CreateProjectModal = ({ isOpen, onClose, anchorElement }: CreateProjectModalProps) => {

	const [name, setName] = useState('')
	const [creating, setCreating] = useState(false)
	const [, createProject] = useAtom(createProjectAtom)

	const modalRef = useRef<HTMLDivElement>(null)
	useClickOutside(modalRef, isOpen, onClose)

	const position = useAnchoredPosition(anchorElement, { placement: 'right' })

	if (!isOpen) return null

	const handleCreate = async () => {
		const trimmed = (name || '').trim()
		if (!trimmed) return
		setCreating(true)
		try {
			await createProject(trimmed)
			onClose()
		} finally {
			setCreating(false)
			setName('')
		}
	}

	return (
		<div className="fixed inset-0 z-50">
			<div ref={modalRef} className="panel-base min-w-[220px] max-w-[260px]" style={position}>
				<div className="space-y-3 p-2 text-sm">
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						className="w-full p-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
						placeholder="Nom del projecte"
						autoFocus
					/>
					<div className="flex items-center justify-center gap-2">
						<button
							onClick={onClose}
							className="px-2 py-1 text-gray-600 hover:text-gray-800"
							disabled={creating}
						>
							Cancelar
						</button>
						<button
							onClick={handleCreate}
							className="px-2 py-1 text-white font-medium bg-blue-700 rounded hover:bg-blue-800 disabled:opacity-60"
							disabled={creating}
						>
							Crear
						</button>
					</div>
				</div>
			</div>
		</div>
	)
}
