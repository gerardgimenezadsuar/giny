import { useEffect, useMemo, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { Delete, FolderOpen } from '@mui/icons-material'
import { fetchRagFilesAtom, ragErrorAtom, ragFilesAtom, ragLoadingAtom } from '@/stores/rag'
import { compactDir } from '@renderer/func'
import { IndexedDocsHeader } from './IndexedDocsHeader'


export const IndexedDocsList = () => {

    const files = useAtomValue(ragFilesAtom)
    const loading = useAtomValue(ragLoadingAtom)
    const error = useAtomValue(ragErrorAtom)
    const [, fetchFiles] = useAtom(fetchRagFilesAtom)

    const [searchQuery, setSearchQuery] = useState('')

    useEffect(() => {
        if (files === null && !loading) {
            fetchFiles()
        }
    }, [files, loading, fetchFiles])

    const splitPath = (pathString: string): { dir: string; name: string } => {
        const parts = pathString.split(/[\/\\]/)
        const name = parts.pop() || ''
        const dir = pathString.slice(0, pathString.length - name.length)
        return { dir, name }
    }

    const filteredFiles = useMemo(() => {
        if (!files) return []
        const query = searchQuery.trim().toLowerCase()
        return query
            ? files.filter(f => f.path.toLowerCase().includes(query))
            : files.slice()
    }, [files, searchQuery])

    const handleDeleteFile = async (filePath: string) => {
        const ok = confirm('Eliminar aquest fitxer de l\'índex?')
        if (!ok) return
        try {
            await window.rag.deleteFile(filePath)
            await fetchFiles()
        } catch (err) {
            console.error('Failed to delete indexed file', err)
        }
    }

    const statusMessage = (() => {
        if (loading) return 'Carregant…'
        if (error) return error
        if (files && files.length === 0) return 'No hi ha documents indexats.'
        if (files && files.length > 0 && filteredFiles.length === 0) return "No s'ha trobat cap resultat."
        return null
    })()

    return (
        <>
            <IndexedDocsHeader
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                loading={loading}
                onRefresh={fetchFiles}
            />

            {statusMessage ? (
                <div className="text-xs text-gray-500 py-2">{statusMessage}</div>
            ) : (
                <ul className="divide-y divide-gray-100">
                    {filteredFiles.map((file) => {
                        const p = file.path
                        const { dir, name } = splitPath(p)
                        return (
                            <li
                                key={p}
                                className="py-1.5 text-gray-700 hover:bg-gray-50 active:bg-gray-100 rounded-md px-1.5 transition-colors group"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div
                                        className="min-w-0 overflow-hidden cursor-pointer"
                                        onClick={() => window.files.openPath(p)}
                                        title="Obrir fitxer"
                                    >
                                        <div className="text-gray-600 text-xs font-medium truncate flex items-center gap-2">
                                            <span className="truncate">{name}</span>
                                            {typeof file.size === 'number' && (
                                                <span className="text-[10px] text-gray-500 flex-shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
                                            )}
                                        </div>
                                        {dir && (
                                            <div className="text-xs text-gray-500 truncate" title={dir}>{compactDir(dir)}</div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => {
                                            e.stopPropagation()
                                            window.files.showInFolder(p)
                                            }}
                                            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                            title="Mostrar a la carpeta"
                                        >
                                            <FolderOpen fontSize="small" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteFile(p)}
                                            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                            title="Eliminar del índex"
                                        >
                                            <Delete fontSize="small" />
                                        </button>
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </>
    )
}