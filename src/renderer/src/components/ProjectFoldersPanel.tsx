import { useCallback } from 'react'
import { useAtom } from 'jotai'

import { FolderListItem } from '@renderer/components/folders/FolderListItem'
import { FolderPicker } from '@renderer/components/folders/FolderPicker'
import { updateProjectFoldersAtom } from '@renderer/stores/projects'


interface ProjectFoldersPanelProps {
    projectId: string
    projectFolders: string[]
    availableFolders: string[]
}

export const ProjectFoldersPanel = ({
    projectId,
    projectFolders,
    availableFolders,
}: ProjectFoldersPanelProps) => {

    const [, updateProjectFolders] = useAtom(updateProjectFoldersAtom)

    const addFolder = useCallback(async (folder: string) => {
        if (projectFolders.includes(folder)) return
        await updateProjectFolders(projectId, [...projectFolders, folder])
    }, [projectId, projectFolders, updateProjectFolders])

    const removeFolder = useCallback(async (folder: string) => {
        await updateProjectFolders(projectId, projectFolders.filter(f => f !== folder))
    }, [projectId, projectFolders, updateProjectFolders])

    return (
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

                <FolderPicker
                    availableFolders={availableFolders}
                    selectedFolders={projectFolders}
                    onAddFolder={addFolder}
                    placement="top"
                    buttonClassName="w-full rounded-xl"
                />
            </div>
        </section>
    )
}
