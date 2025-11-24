import { useEffect, useMemo, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { Delete, Folder, InsertDriveFile, ExpandMore } from '@mui/icons-material'
import { fetchRagFilesAtom, ragErrorAtom, ragFilesAtom, ragLoadingAtom, ragStatsAtom } from '@/stores/rag'
import { splitPathFromFileName } from '@renderer/func'
import { FolderListItem } from '@/components/folders/FolderListItem'


type IndexedFoldersListProps = {query?: string}
type FileItem = { path: string; name: string; size?: number }
type Group = { files: FileItem[] }

export const IndexedFoldersList = ({ query = '' }: IndexedFoldersListProps) => {

	const files = useAtomValue(ragFilesAtom)
	const loading = useAtomValue(ragLoadingAtom)
	const error = useAtomValue(ragErrorAtom)
	const stats = useAtomValue(ragStatsAtom as any)
	const [, fetchFiles] = useAtom(fetchRagFilesAtom)

	const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({})
	const [openSubfolders, setOpenSubfolders] = useState<Record<string, boolean>>({})

	useEffect(() => {
		if (files === null && !loading) {
			fetchFiles()
		}
	}, [files, loading, fetchFiles])

	const trimmedQuery = query.trim().toLowerCase()

	const groupFilesBySubfolders = (rootDir: string, files: FileItem[]) => {

		const groups = new Map<string, Group>()

		for (const f of files) {

			const { dir: fileDir } = splitPathFromFileName(f.path)
			let key = rootDir

			if (fileDir.toLowerCase().startsWith(rootDir.toLowerCase())) {
				let rel = fileDir.slice(rootDir.length)
				rel = rel.replace(/^[/\\]/, '')
				if (rel) {
					const firstSegment = rel.split(/[\\/]/)[0]
					// subcarpeta immediata sota el root
					key = rootDir + (rootDir.includes('\\') ? '\\' : '/') + firstSegment
				}
			}
			const existing = groups.get(key) || { files: [] }
			existing.files.push(f)
			groups.set(key, existing)
		}

		const rootGroup = groups.get(rootDir) || { files: [] }
		const subfolderGroups = Array.from(groups.entries())
			.filter(([subDir]) => subDir !== rootDir)
			.map(([subDir, g]) => ({
				subDir,
				files: g.files,
			}))
			.sort((a, b) => a.subDir.localeCompare(b.subDir, undefined))

		return { rootGroup, subfolderGroups }
	}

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

	const indexedRoots: string[] = useMemo(
		() => (stats && (stats as any).indexedFolders) || [],
		[stats]
	)

	// render filtered folder list grouped by indexed root folders
	const folderEntries = useMemo(() => {
		// TODO: Refactor as external function
		const findParentRoot = (dir: string): string => {
			if (!indexedRoots || indexedRoots.length === 0) return dir

			let bestMatch: string | null = null
			for (const root of indexedRoots) {
				if (
					dir === root ||
					dir.startsWith(
						root +
						(root.endsWith('/') || root.endsWith('\\')
							? ''
							: root.includes('\\')
								? '\\'
								: '/')
					)
				) {
					if (!bestMatch || root.length > bestMatch.length) {
						bestMatch = root
					}
				}
			}
			return bestMatch || dir
		}

		const groups = new Map<string, { files: { path: string; name: string; size?: number }[]; totalSize: number }>()

		for (const [dir, folder] of filesByFolder.entries()) {
			const filteredFiles = trimmedQuery
				? folder.files.filter(f => (f.path.toLowerCase().includes(trimmedQuery) || f.name.toLowerCase().includes(trimmedQuery)))
				: folder.files.slice()

			if (filteredFiles.length === 0) continue

			const parentDir = findParentRoot(dir)
			const existing = groups.get(parentDir) || { files: [], totalSize: 0 }
			existing.files.push(...filteredFiles)
			// maintain full size for consistency with Indexer
			existing.totalSize += folder.totalSize
			groups.set(parentDir, existing)
		}

		const result = Array.from(groups.entries()).map(([dir, group]) => {
			group.files.sort((a, b) => a.name.localeCompare(b.name, undefined))
			return { dir, files: group.files, totalSize: group.totalSize }
		})

		// hide empty folders after filtering
		const nonEmpty = result.filter(e => e.files.length > 0)
		nonEmpty.sort((a, b) => a.dir.localeCompare(b.dir, undefined))
		return nonEmpty
	}, [filesByFolder, trimmedQuery, indexedRoots])

	useEffect(() => {
		if (trimmedQuery) {
			const nextFolders: Record<string, boolean> = {}
			const nextSubfolders: Record<string, boolean> = {}

			for (const { dir, files } of folderEntries) {
				if (files.length === 0) continue
				nextFolders[dir] = true

				const { subfolderGroups } = groupFilesBySubfolders(dir, files as FileItem[])
				for (const { subDir, files: subFiles } of subfolderGroups) {
					if (subFiles.length > 0) {
						nextSubfolders[subDir] = true
					}
				}
			}

			setOpenFolders(nextFolders)
			setOpenSubfolders(nextSubfolders)
		} else {
			setOpenFolders({})
			setOpenSubfolders({})
		}
	}, [trimmedQuery, folderEntries])

	const toggleFolder = (dir: string) => setOpenFolders(prev => ({ ...prev, [dir]: !prev[dir] }))
	const toggleSubfolder = (subDir: string) => setOpenSubfolders(prev => ({ ...prev, [subDir]: !prev[subDir] }))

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
			if (files) {
				for (const f of files) {
					if (f.path.toLowerCase().startsWith(dir.toLowerCase())) {
						await window.rag.deleteFile(f.path)
					}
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
					{folderEntries.map(({ dir, files, totalSize }) => {

						const { rootGroup, subfolderGroups } = groupFilesBySubfolders(dir, files as FileItem[])

						return (
							<div key={dir} className="">
								<FolderListItem
									dir={dir}
									filesCount={files.length}
									totalSizeBytes={totalSize}
									expanded={!!openFolders[dir]}
									onToggle={() => toggleFolder(dir)}
									onOpen={() => window.files.openPath(dir)}
									onDelete={() => handleDeleteFolder(dir)}
								/>

								<div className={`${openFolders[dir] ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1'} transition-all duration-200`}>
									{openFolders[dir] && (
										<div className="mt-2 space-y-3">
											{/* files directly in the root folder */}
											{rootGroup.files.length > 0 && (
												<ul className="divide-y divide-gray-100">
													{rootGroup.files.map((f) => (
														<li
															key={f.path}
															className="py-1.5 px-2 rounded-md hover:bg-gray-50 active:bg-gray-100 transition-colors group"
														>
															<div className="flex items-center justify-between gap-3">
																<div
																	className="min-w-0 overflow-hidden cursor-pointer"
																	onClick={() => window.files.openPath(f.path)}
																	title="Obrir fitxer"
																>
																	<div className="text-gray-700 text-sm truncate flex items-center gap-2 h-6">
																		<InsertDriveFile className="text-gray-400 shrink-0" fontSize="small" />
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

											{/* immediate subfolders */}
											{subfolderGroups.map(({ subDir, files: subFiles }) => {
												const isOpen = !!openSubfolders[subDir]
												return (
													<div key={subDir} className="space-y-1">
														<button
															type="button"
															onClick={() => toggleSubfolder(subDir)}
															className="w-full flex items-center justify-between px-2 py-1 text-xs rounded-md hover:bg-gray-50"
														>
															<div className="flex items-center gap-2 text-gray-700 min-w-0">
																<ExpandMore
																	className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
																	fontSize="small"
																/>
																<Folder className="text-gray-400 shrink-0" />
																<span className="font-medium truncate text-gray-700">
																	{subDir.split(/[\\/]/).pop() || subDir}
																</span>
															</div>
															<div className="flex items-center gap-2 text-xs text-gray-400 shrink-0">
																<span>{subFiles.length} fitxers</span>
															</div>
														</button>
														{isOpen && (
															<ul className="divide-y divide-gray-100">
																{subFiles.map((f) => (
																	<li
																		key={f.path}
																		className="py-1.5 pl-6 pr-2 rounded-md hover:bg-gray-50 active:bg-gray-100 transition-colors group"
																	>
																		<div className="flex items-center justify-between gap-3">
																			<div
																				className="min-w-0 overflow-hidden cursor-pointer"
																				onClick={() => window.files.openPath(f.path)}
																				title="Obrir fitxer"
																			>
																				<div className="text-gray-700 text-sm truncate flex items-center gap-2 h-6">
																					<InsertDriveFile className="text-gray-400 shrink-0" fontSize="small" />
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
												)
											})}
										</div>
									)}
								</div>
							</div>
						)
					})}
				</div>
			)}
		</div>
	)
}
