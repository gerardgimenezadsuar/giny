import { useEffect, useMemo, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import { FolderOpen } from '@mui/icons-material'
import { mainViewAtom } from '@/stores/app'
import { fetchRagStatsAtom, ragStatsAtom } from '@/stores/rag'
import { conversationsIndexAtom, loadConversationAtom } from '@/stores/conversations'
import { currentProjectAtom, updateProjectFoldersAtom } from '@/stores/projects'

import { InputChat } from '@/components'
import { FolderListItem } from '@/components/folders/FolderListItem'


export const ProjectScreen = () => {

	const project = useAtomValue(currentProjectAtom)
	const [, updateProjectFolders] = useAtom(updateProjectFoldersAtom)
	const [conversationsIndex] = useAtom(conversationsIndexAtom)
	const [, loadConversation] = useAtom(loadConversationAtom)
	const [, setMainView] = useAtom(mainViewAtom)

	const [ , fetchRagStats ] = useAtom(fetchRagStatsAtom as any)
	const [ ragStats ] = useAtom(ragStatsAtom as any)

	const [pickerOpen, setPickerOpen] = useState(false)

	useEffect(() => { fetchRagStats() }, [fetchRagStats])

	const availableFolders: string[] = useMemo(() => (ragStats && (ragStats as any).indexedFolders) || [], [ragStats])
	const projectFolders = project?.folders || []

	const projectConversations = useMemo(
		() => conversationsIndex.filter(c => c.projectId === project?.id),
		[conversationsIndex, project?.id]
	)

	const addFolder = async (folder: string) => {
		if (!project || projectFolders.includes(folder)) return
		await updateProjectFolders(project.id, [...projectFolders, folder])
	}
	const removeFolder = async (folder: string) => {
		if (!project) return
		await updateProjectFolders(project.id, projectFolders.filter(f => f !== folder))
	}

	if (!project) {
		return (
			<div className="h-full w-full flex items-center justify-center">
				<div className="text-gray-500">Cap projecte seleccionat</div>
			</div>
		)
	}

	return (
		<div className="h-full w-full flex flex-col items-stretch">
			<div className="flex-1 flex flex-col items-center justify-center px-8 py-10">
				<div className="w-full max-w-5xl mx-auto flex flex-col gap-10">
					<div className="text-center">
						<span className="text-2xl font-semibold text-gray-900">{project.name}</span>
						<p className="mt-1 text-sm text-gray-500">
							Converses i context per aquest projecte
						</p>
					</div>

					<div className="mx-auto w-full max-w-3xl">
						<InputChat
							variant="centered"
							placeholder="Comença una nova conversa en aquest projecte..."
							projectId={project.id}
							onSendConversation={(conversation) => {
								if (conversation) {
									setMainView(MAIN_VIEWS.main as any)
								}
							}}
						/>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                        {/* chats */}
						<section>
							<span className="text-sm font-medium text-gray-700 mb-2">Converses del projecte</span>
							{projectConversations.length === 0 ? (
								<p className="text-sm text-gray-500">
									Encara no hi ha converses associades a aquest projecte.
								</p>
							) : (
								<ul className="mt-2 space-y-1">
									{projectConversations.map((conv) => (
										<li key={conv.id}>
											<button
												type="button"
												onClick={async () => {
													await loadConversation(conv.id)
													setMainView(MAIN_VIEWS.main as any)
												}}
												className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100"
											>
												<span className="truncate block">{conv.title}</span>
												{conv.lastMessage && (
													<span className="mt-0.5 block text-xs text-gray-400 truncate">
														{conv.lastMessage}
													</span>
												)}
											</button>
										</li>
									))}
								</ul>
							)}
						</section>

						{/* folders */}
						<section>
							<span className="text-sm font-medium text-gray-700 mb-2">Carpetes del projecte</span>

							<div className="space-y-4">
								<div className="space-y-2">
									{projectFolders.length === 0 && (
										<div className="text-xs text-gray-400">Cap carpeta associada</div>
									)}

									{projectFolders.map((folder) => (
										<FolderListItem
											key={folder}
											dir={folder}
											expanded={false}
											onOpen={() => window.files.openPath(folder)}
											onDelete={() => removeFolder(folder)}
										/>
									))}
								</div>

								<div className="relative">
									<button
										type="button"
										onClick={() => setPickerOpen(o => !o)}
										className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-md border border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-colors"
									>
										<FolderOpen className="text-gray-500" fontSize="small" />
										<span className="text-gray-700">Afegir carpetes</span>
									</button>
									{pickerOpen && (
										<div className="absolute z-10 mt-2 w-full max-h-56 overflow-auto bg-white border border-gray-200 rounded-md shadow-lg">
											{availableFolders.length === 0 ? (
												<div className="px-3 py-2 text-sm text-gray-500">No hi ha carpetes indexades</div>
											) : (
												availableFolders.map((folder) => {
													const isSelected = projectFolders.includes(folder)
													return (
														<button
															key={folder}
															type="button"
															onClick={() => { !isSelected && addFolder(folder) }}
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
						</section>
					</div>
				</div>
			</div>
		</div>
	)
}
