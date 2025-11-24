import { useCallback, useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import { FolderOpen, MoreHoriz } from '@mui/icons-material'
import { mainViewAtom } from '@/stores/app'
import { fetchRagStatsAtom, ragStatsAtom } from '@/stores/rag'
import { conversationsIndexAtom, loadConversationAtom } from '@/stores/conversations'
import { currentProjectAtom, updateProjectFoldersAtom } from '@/stores/projects'
import type { ConversationSummary } from '@shared/types'

import { InputChat } from '@/components'
import { FolderListItem } from '@/components/folders/FolderListItem'
import { ChatOptionsModal } from '@/components/modals'


export const ProjectScreen = () => {

	const project = useAtomValue(currentProjectAtom)
	const [, updateProjectFolders] = useAtom(updateProjectFoldersAtom)
	const [conversationsIndex] = useAtom(conversationsIndexAtom)
	const [, loadConversation] = useAtom(loadConversationAtom)
	const [, setMainView] = useAtom(mainViewAtom)

	const [ , fetchRagStats ] = useAtom(fetchRagStatsAtom as any)
	const [ ragStats ] = useAtom(ragStatsAtom as any)

	const [pickerOpen, setPickerOpen] = useState(false)
	const [chatOptionsOpen, setChatOptionsOpen] = useState(false)
	const [conversationForOptions, setConversationForOptions] = useState<ConversationSummary | null>(null)
	const [optionsAnchorEl, setOptionsAnchorEl] = useState<HTMLElement | null>(null)

	useEffect(() => { fetchRagStats() }, [fetchRagStats])

	const availableFolders: string[] = useMemo(() => (ragStats && (ragStats as any).indexedFolders) || [], [ragStats])
	const projectFolders = project?.folders || []

	const projectConversations = useMemo(
		() => conversationsIndex.filter(c => c.projectId === project?.id),
		[conversationsIndex, project?.id]
	)
	const dateFormatter = useMemo(
		() => new Intl.DateTimeFormat('ca-ES', { day: '2-digit', month: '2-digit' }),
		[]
	)
	const formatConversationDate = useCallback((value?: string) => {
		if (!value) return ''
		const parsed = new Date(value)
		if (Number.isNaN(parsed.getTime())) return ''
		return dateFormatter.format(parsed).replace('.', '')
	}, [dateFormatter])
	const formattedConversations = useMemo(() => (
		projectConversations.map(conv => ({
			summary: conv,
			lastUpdateLabel: formatConversationDate(conv.updatedAt)
		}))
	), [formatConversationDate, projectConversations])

	const addFolder = async (folder: string) => {
		if (!project || projectFolders.includes(folder)) return
		await updateProjectFolders(project.id, [...projectFolders, folder])
	}
	const removeFolder = async (folder: string) => {
		if (!project) return
		await updateProjectFolders(project.id, projectFolders.filter(f => f !== folder))
	}

	const handleOpenChatOptions = useCallback((conversation: ConversationSummary, event: MouseEvent<HTMLButtonElement>) => {
		event.stopPropagation()
		setConversationForOptions(conversation)
		setOptionsAnchorEl(event.currentTarget)
		setChatOptionsOpen(true)
	}, [])

	const handleCloseChatOptions = useCallback(() => {
		setChatOptionsOpen(false)
		setConversationForOptions(null)
		setOptionsAnchorEl(null)
	}, [])

	if (!project) {
		return (
			<div className="h-full w-full flex items-center justify-center">
				<div className="text-gray-500">Cap projecte seleccionat</div>
			</div>
		)
	}

	return (
		<>
		<div className="h-full w-full flex flex-col items-stretch">
			<div className="flex-1 flex flex-col items-center justify-center px-8 py-10">
				<div className="w-full max-w-5xl mx-auto flex flex-col gap-6">
					<span className="text-2xl text-center font-semibold text-gray-900">{project.name}</span>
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
							<div className="px-2 py-2">
								{formattedConversations.length === 0 ? (
									<p className="text-sm text-gray-500">
										Cap conversa associada encara.
									</p>
								) : (
									<ul className="space-y-1">
										{formattedConversations.map(({ summary, lastUpdateLabel }) => (
											<li
												key={summary.id}
												className="px-3 py-2 rounded-2xl transition-colors group hover:bg-gray-100/70 flex items-start gap-3"
											>
												<button
													type="button"
													onClick={async () => {
														await loadConversation(summary.id)
														setMainView(MAIN_VIEWS.main as any)
													}}
													className="flex-1 text-left min-w-0 overflow-hidden"
												>
													<span className="font-medium text-gray-800 truncate block">
														{summary.title}
													</span>
													{summary.lastMessage && (
														<p className="mt-1 text-xs text-gray-500 line-clamp-2">
															{summary.lastMessage}
														</p>
													)}
												</button>
												<div className="flex flex-col items-end gap-1 flex-shrink-0">
													{lastUpdateLabel && (
														<span className="text-xs text-gray-400">
															{lastUpdateLabel}
														</span>
													)}
													<button
														type="button"
														onClick={(event) => handleOpenChatOptions(summary, event)}
														className="p-1 text-gray-400 hover:text-gray-600 transition-colors rounded-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
														aria-label="Opcions de la conversa"
													>
														<MoreHoriz fontSize="small" />
													</button>
												</div>
											</li>
										))}
									</ul>
								)}
							</div>
						</section>

						{/* folders */}
						<section>
							<div className="px-2 py-2 space-y-4 rounded-2xl">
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
										className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-xl border border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-colors"
									>
										<FolderOpen className="text-gray-500" fontSize="small" />
										<span className="text-gray-700">Afegir carpetes</span>
									</button>
									{pickerOpen && (
										<div className="absolute z-10 mt-2 w-full max-h-56 overflow-auto bg-white border border-gray-200 rounded-xl shadow-lg">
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
		<ChatOptionsModal
			isOpen={chatOptionsOpen}
			onClose={handleCloseChatOptions}
			conversation={conversationForOptions}
			anchorElement={optionsAnchorEl}
		/>
		</>
	)
}
