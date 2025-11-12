import { useEffect, useMemo, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { Delete, DeleteOutline, ExpandMore, Folder, InsertDriveFile, Search } from '@mui/icons-material'
import { fetchRagFilesAtom, ragErrorAtom, ragFilesAtom, ragLoadingAtom } from '@/stores/rag'
import { compactDir, formatBytes, getLastFolder, splitPathFromFileName } from '@renderer/func'


type IndexedFoldersListProps = {
	query?: string
}

export const IndexedFoldersList = ({ query = '' }: IndexedFoldersListProps) => {

	const files = useAtomValue(ragFilesAtom)
	const loading = useAtomValue(ragLoadingAtom)
	const error = useAtomValue(ragErrorAtom)
	const [, fetchFiles] = useAtom(fetchRagFilesAtom)

	const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({})

	useEffect(() => {
		if (files === null && !loading) {
			fetchFiles()
		}
	}, [files, loading, fetchFiles])

	const trimmedQuery = query.trim().toLowerCase()

	const filesByFolder = useMemo(() => {
		const map = new Map<string, { files: {   
            path: string; 
            name: string; 
            size?: number 
        }[]; totalSize: number }>()

		if (!files) return map
		for (const f of files) {
			const { dir, name } = splitPathFromFileName(f.path)
			const folder = map.get(dir) || { files: [], totalSize: 0 }
			folder.files.push({ path: f.path, name, size: typeof f.size === 'number' ? f.size : undefined })
			folder.totalSize += typeof f.size === 'number' ? f.size : 0
			map.set(dir, folder)
		}
		return map
	}, [files])

	// render filtered folder list 
	const folderEntries = useMemo(() => {
		const folder = Array.from(filesByFolder.entries()).map(([dir, f]) => {
			const filteredFiles = trimmedQuery
				? f.files.filter(f => (f.path.toLowerCase().includes(trimmedQuery) || f.name.toLowerCase().includes(trimmedQuery)))
				: f.files.slice()
			filteredFiles.sort((a, b) => a.name.localeCompare(b.name, undefined))
			return { dir, files: filteredFiles, totalSize: f.totalSize }
		})
		// hide empty folders after filtering
		const nonEmpty = folder.filter(e => e.files.length > 0)
		nonEmpty.sort((a, b) => a.dir.localeCompare(b.dir, undefined))
		return nonEmpty
	}, [filesByFolder, trimmedQuery])

	// Expand folders with matches when searching; collapse all when query is empty
	useEffect(() => {
		if (trimmedQuery) {
			const next: Record<string, boolean> = {}
			for (const { dir, files } of folderEntries) {
				next[dir] = files.length > 0
			}
			setOpenFolders(next)
		} else {
			setOpenFolders({})
		}
	}, [trimmedQuery, folderEntries])

	const toggleFolder = (dir: string) => setOpenFolders(prev => ({ ...prev, [dir]: !prev[dir] }))

	const handleDeleteFile = async (filePath: string) => {
		const ok = confirm("Eliminar aquest fitxer de l'índex?")
		if (!ok) return
		try {
			await window.rag.deleteFile(filePath)
			await fetchFiles()
		} catch (err) {
			console.error('Failed to delete indexed file', err)
		}
	}

	const handleDeleteFolder = async (dir: string) => {
		const ok = confirm("Eliminar aquesta carpeta (i els seus fitxers) de l'índex?")
		if (!ok) return
		try {
			const entry = filesByFolder.get(dir)
			if (entry) {
				for (const f of entry.files) {
					await window.rag.deleteFile(f.path)
				}
			}
			await fetchFiles()
		} catch (err) {
			console.error('Failed to delete indexed folder', err)
		}
	}

	const statusMessage = (() => {
		if (loading) return 'Carregant…'
		if (error) return error
		if (files && files.length === 0) return 'No hi ha documents indexats.'
		if (files && files.length > 0 && folderEntries.length === 0) return "No s'ha trobat cap resultat."
		return null
	})()

	return (
		<div className="mt-2">
			{statusMessage ? (
				<div className="text-sm text-gray-500 py-2">{statusMessage}</div>
			) : (
				<div className="space-y-2">
					{folderEntries.map(({ dir, files, totalSize }) => (
						<div key={dir} className="">
                            <button
								onClick={() => toggleFolder(dir)}
                                className="group w-full rounded-md ring-1 ring-gray-100 bg-white hover:ring-gray-200 transition-colors p-2"
							>
								<div className="flex items-center justify-between gap-3">
									<div className="flex items-center gap-2 min-w-0">
										<ExpandMore className={`!text-base text-gray-500 transition-transform ${openFolders[dir] && 'rotate-180'}`}/>
                                        <div
                                            className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white shrink-0"
                                        >
                                            <Folder className="!text-base" />
                                        </div>
										<div className="min-w-0 text-left">
											<span className="block font-medium text-gray-900 truncate">{getLastFolder(dir)}</span>
                                            <span className="block text-sm text-gray-500 truncate" title={dir}>{compactDir(dir)}</span>
										</div>
									</div>
                                    <div className="flex items-center gap-0 flex-shrink-0">
                                        <div className="text-sm mr-2 text-gray-500 flex items-center gap-2">
                                            <span>{files.length} fitxers</span>
                                            <span>·</span>
                                            <span>{formatBytes(totalSize)}</span>
                                        </div>
                                        <div className="w-6 h-6 flex items-center justify-center">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); window.files.openPath(dir) }}
                                                className={`p-1 text-gray-400 hover:text-gray-600 transition-opacity
                                                    ${openFolders[dir] 
                                                        ? 'opacity-100 pointer-events-auto' 
                                                        : 'opacity-0 group-hover:opacity-100'
                                                    }`}
                                                title="Veure carpeta"
                                            >
                                                <Search fontSize="small" />
                                            </button>
                                        </div>
										<div className="w-6 h-6 flex items-center justify-center">
											<button
												onClick={(e) => { e.stopPropagation(); handleDeleteFolder(dir) }}
												className={`p-1 text-gray-400 hover:text-gray-600 transition-opacity
													${openFolders[dir] 
														? 'opacity-100 pointer-events-auto' 
														: 'opacity-0 group-hover:opacity-100'
													}`}
												title="Eliminar carpeta"
											>
												<DeleteOutline fontSize="small" />
											</button>
										</div>
                                    </div>
								</div>
							</button>

							<div className={`${openFolders[dir] ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1'} transition-all duration-200`}>
								{openFolders[dir] && (
									<ul className="mt-2 divide-y divide-gray-100">
										{files.map((f) => (
                                            <li key={f.path} className="py-1.5 px-2 rounded-md hover:bg-gray-50 active:bg-gray-100 transition-colors group">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div
                                                        className="min-w-0 overflow-hidden cursor-pointer"
                                                        onClick={() => window.files.openPath(f.path)}
                                                        title="Obrir fitxer"
                                                    >
                                                        <div className="text-gray-700 text-sm truncate flex items-center gap-2 h-6">
                                                            <InsertDriveFile className="text-gray-400 shrink-0" fontSize="small"/>
                                                            <span className="truncate">{f.name}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 flex-shrink-0 h-6">
                                                        <span className="text-right text-xs text-gray-500">
                                                            {typeof f.size === 'number' ? `${(f.size / 1024).toFixed(0)} KB` : ''}
                                                        </span>
                                                        <button
                                                            onClick={() => handleDeleteFile(f.path)}
                                                            className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                                            title="Eliminar del índex"
                                                        >
                                                            <Delete fontSize="small" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </li>
									    ))}
								    </ul>
								)}
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	)
}
