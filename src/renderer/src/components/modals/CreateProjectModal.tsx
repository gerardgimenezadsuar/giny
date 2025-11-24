import { useEffect, useMemo, useRef, useState } from 'react'
import { useAtom } from 'jotai'
import { useClickOutside } from '../../hooks/useClickOutside'
import { createProjectAtom } from '../../stores/projects'
import { FolderOpen } from '@mui/icons-material'
import { fetchRagStatsAtom, ragStatsAtom } from '../../stores/rag'

interface CreateProjectModalProps {
	isOpen: boolean
	onClose: () => void
}

export const CreateProjectModal = ({ isOpen, onClose }: CreateProjectModalProps) => {

	const [name, setName] = useState('')
	const [creating, setCreating] = useState(false)
	const [selectedFolders, setSelectedFolders] = useState<string[]>([])
	const [showFolderPicker, setShowFolderPicker] = useState(false)

	const [, createProject] = useAtom(createProjectAtom)
	const [ , fetchRagStats ] = useAtom(fetchRagStatsAtom as any)
	const [ ragStats ] = useAtom(ragStatsAtom as any)

	const modalRef = useRef<HTMLDivElement>(null)
	useClickOutside(modalRef, isOpen, onClose)

	useEffect(() => {
		fetchRagStats()
	}, [fetchRagStats])

	const availableFolders = useMemo(() => (ragStats && (ragStats as any).indexedFolders) || [], [ragStats])

	const addFolder = (folder: string) => {
		if (!selectedFolders.includes(folder)) {
			setSelectedFolders(prev => [...prev, folder])
		}
	}
	const removeFolder = (folder: string) => {
		setSelectedFolders(prev => prev.filter(f => f !== folder))
	}

	const handleCreate = async () => {
		const trimmed = (name || '').trim()
		if (!trimmed) return
		setCreating(true)
		try {
			await createProject(trimmed, selectedFolders)
			onClose()
		} finally {
			setCreating(false)
			setName('')
			setSelectedFolders([])
		}
	}

	if (!isOpen) return null

	return (
		<div className="fixed inset-0 z-50 bg-black/20 flex items-center justify-center">
			<div
				ref={modalRef}
				className="bg-white rounded-xl shadow-xl w-[560px] max-w-[92vw] ring-1 ring-gray-200"
			>
				<div className="p-4 space-y-4">
					<div className="space-y-2">
						<label className="block text-sm font-medium text-gray-700">
							Nom del projecte
						</label>
						<input
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-400 text-gray-900 placeholder:text-gray-400"
							placeholder="Nou Projecte"
							autoFocus
						/>
					</div>

					<div className="space-y-2">
						<label className="block text-sm font-medium text-gray-700">
							Carpetes de documents
						</label>
						<div className="space-y-2">
							<div className="flex flex-wrap gap-2">
								{selectedFolders.map((f) => (
									<span key={f} className="inline-flex items-center gap-2 px-2 py-1 text-xs rounded-full bg-gray-100 border border-gray-200 text-gray-700">
										{f.split(/[\\\/]/).pop() || f}
										<button onClick={() => removeFolder(f)} className="text-gray-400 hover:text-gray-600">
											&times;
										</button>
									</span>
								))}
								{selectedFolders.length === 0 && (
									<span className="text-xs text-gray-400">Cap carpeta seleccionada</span>
								)}
							</div>

							<div className="relative">
								<button
									type="button"
									onClick={() => setShowFolderPicker((s) => !s)}
									className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-colors"
								>
									<FolderOpen className="text-gray-500" fontSize="small" />
									<span className="text-gray-700">Afegir carpetes</span>
								</button>
								{showFolderPicker && (
									<div className="absolute z-10 mt-2 w-full max-h-48 overflow-auto bg-white border border-gray-200 rounded-md shadow-lg">
										{availableFolders.length === 0 ? (
											<div className="px-3 py-2 text-sm text-gray-500">No hi ha carpetes indexades</div>
										) : (
											availableFolders.map((folder) => {
												const isSelected = selectedFolders.includes(folder)
												return (
													<button
														key={folder}
														type="button"
														onClick={() => { addFolder(folder); }}
														disabled={isSelected}
														className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-gray-50 ${isSelected ? 'text-gray-400 cursor-not-allowed' : 'text-gray-700'}`}
													>
														<span className="truncate">{folder}</span>
														{isSelected && <span className="text-xs">Afegida</span>}
													</button>
												)
											})
										)}
									</div>
								)}
							</div>
						</div>
					</div>
				</div>

				<div className="px-5 py-3 border-t border-gray-200 flex items-center justify-end gap-3">
					<button
						onClick={onClose}
						className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800"
						disabled={creating}
					>
						Cancelar
					</button>
					<button
						onClick={handleCreate}
						className="px-3 py-1.5 text-sm text-white font-medium bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60"
						disabled={creating}
					>
						Crear
					</button>
				</div>
			</div>
		</div>
	)
}
