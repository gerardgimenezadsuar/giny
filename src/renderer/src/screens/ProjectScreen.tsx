import { useAtom, useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import { mainViewAtom } from '@renderer/stores/app'
import { currentProjectAtom } from '@renderer/stores/projects'

import { InputChat } from '@renderer/components'
import { ProjectConversations } from '@renderer/components/ProjectConversations'
import { ProjectFoldersPanel } from '@renderer/components/ProjectFoldersPanel'
import { useRagStats } from '@renderer/hooks/useRagStats'


export const ProjectScreen = () => {

	const project = useAtomValue(currentProjectAtom)
	const [mainView, setMainView] = useAtom(mainViewAtom)

	const { indexedFolders } = useRagStats()
	const projectFolders = project?.folders || []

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
				<div className="w-full max-w-5xl mx-auto flex flex-col gap-6">
					<span className="text-2xl text-center font-semibold text-gray-900">{project.name}</span>
					{mainView === MAIN_VIEWS.project && (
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
					)}

					<div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
						<ProjectConversations projectId={project.id} />
						<ProjectFoldersPanel
							projectId={project.id}
							projectFolders={projectFolders}
							availableFolders={indexedFolders}
						/>
					</div>
				</div>
			</div>
		</div>
	)
}
