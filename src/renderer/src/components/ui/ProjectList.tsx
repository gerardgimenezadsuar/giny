import { useCallback, useRef, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { MoreHoriz, WorkspacesOutlined } from '@mui/icons-material'
import { mainViewAtom } from '@/stores/app'
import { MAIN_VIEWS } from '@shared/constants'
import { currentProjectAtom, projectsIndexAtom, selectProjectAtom } from '@/stores/projects'

import { NewProjectButton } from '@/components/buttons/NewProjectButton'
import { ProjectOptionsModal, CreateProjectModal } from '@/components/modals'


type ProjectSummary = { id: string; name: string }

export const ProjectList = () => {

	const projectes = useAtomValue(projectsIndexAtom)
	const currentProject = useAtomValue(currentProjectAtom)
	const [mainView, setMainView] = useAtom(mainViewAtom)
	const [, selectProject] = useAtom(selectProjectAtom)

	const optionsButtonRef = useRef<HTMLButtonElement>(null)

	const [optionsOpen, setOptionsOpen] = useState(false)
	const [selectedProject, setSelectedProject] = useState<ProjectSummary | null>(null)
	const [createOpen, setCreateOpen] = useState(false)

	const handleOpenCreate = useCallback(() => {
		setCreateOpen(true)
	}, [])

	const handleOpenOptions = (project: ProjectSummary, event: React.MouseEvent) => {
		event.stopPropagation()
		setSelectedProject(project)
		setOptionsOpen(true)
		optionsButtonRef.current = event.currentTarget as HTMLButtonElement
	}

	const handleCloseOptions = () => {
		setOptionsOpen(false)
		setSelectedProject(null)
	}

	const handleSelectProject = async (project: ProjectSummary) => {
		await selectProject(project.id)
		setMainView(MAIN_VIEWS.project)
	}
	if (projectes.length === 0) {
		return (
			<div className="px-4 py-8 text-center">
				<p className="text-sm text-gray-500">No hi ha projectes</p>
			</div>
		)
	}

	return (
		<>
            <div className="px-4">
                <NewProjectButton onClick={handleOpenCreate} />
            </div>
			{projectes.map((projecte) => {
				const isActive = mainView === MAIN_VIEWS.project && currentProject?.id === projecte.id
				const isOptionsTarget = selectedProject?.id === projecte.id && optionsOpen
				return (
					<div
						key={projecte.id}
						className={`flex items-center space-x-2 px-4 py-1 cursor-pointer transition-colors rounded-lg mx-2 group ${
							isActive || isOptionsTarget ? 'bg-gray-200' : 'hover:bg-gray-200'
						}`}
						onClick={() => handleSelectProject(projecte)}
					>
						<div className="flex items-center space-x-2 flex-1 min-w-0">
							<WorkspacesOutlined className="text-gray-500" fontSize="small" />
							<span className="text-sm text-gray-700 truncate">
								{projecte.name}
							</span>
						</div>
						<button
							className={`transition-opacity p-0.5 rounded-sm flex-shrink-0 ${
								isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
							}`}
							onClick={(e) => handleOpenOptions(projecte, e)}
							ref={selectedProject?.id === projecte.id ? optionsButtonRef : undefined}
						>
							<MoreHoriz className="w-3 h-3 text-gray-400 hover:text-gray-600" fontSize="small" />
						</button>
					</div>
				)
			})}

			<ProjectOptionsModal
				isOpen={optionsOpen}
				onClose={handleCloseOptions}
				project={selectedProject}
				anchorElement={optionsButtonRef.current}
			/>

			<CreateProjectModal
				isOpen={createOpen}
				onClose={() => setCreateOpen(false)}
			/>
		</>
	)
}
