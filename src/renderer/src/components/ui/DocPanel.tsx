import { CopyBtn } from "../buttons/CopyBtn";
import { CloseBtn } from "../buttons/CloseBtn";
import { FileBtn } from "../buttons/FileBtn";
import { useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { fetchRagFilesAtom, ragErrorAtom, ragFilesAtom, ragLoadingAtom } from "@/stores/rag";
import { Delete, Refresh, FolderOpen } from '@mui/icons-material'

interface DocPanelProps {
    onClose: () => void;
}

export const DocPanel = ({ onClose }: DocPanelProps) => {

    const files = useAtomValue(ragFilesAtom)
    const loading = useAtomValue(ragLoadingAtom)
    const error = useAtomValue(ragErrorAtom)
    const [, fetchFiles] = useAtom(fetchRagFilesAtom)

    useEffect(() => {
        if (files === null && !loading) {
            fetchFiles()
        }
    }, [files, loading, fetchFiles])

    const splitPath = (pathString: string): { dir: string; name: string } => {
        const parts = pathString.split(/[/\\]/)
        const name = parts.pop() || ''
        const dir = pathString.slice(0, pathString.length - name.length)
        return { dir, name }
    }

    const compactDir = (dir: string): string => {
        if (!dir) return ''
        const parts = dir.split(/[/\\]/).filter(Boolean)
        if (parts.length <= 2) return dir
        const lastTwo = parts.slice(-2).join('/')
        return `…/${lastTwo}/`
    }

    return (
        <div className="w-2/5 border-l border-gray-200 flex flex-col bg-white overflow-hidden">
            <div className="p-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <FileBtn />
                    <div className="flex items-center gap-2">
                        <CopyBtn />
                        <CloseBtn onClick={onClose} />
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col pb-6">
                <div className="px-4 pt-2 pb-2 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <span className="text-md font-semibold text-blue-600 leading-tight">
                            Documents indexats
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-gray-500">{files?.length ?? 0}</span>
                            <button
                                onClick={() => fetchFiles()}
                                className="p-1.5 rounded-md text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                                disabled={loading}
                            >
                                <Refresh fontSize="small" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden text-sm px-4">
                    {loading && (
                        <div className="text-xs text-gray-500 py-2">Carregant…</div>
                    )}
                    {error && (
                        <div className="text-xs text-red-600 py-2">{error}</div>
                    )}
                    {!loading && !error && files && files.length === 0 && (
                        <div className="text-xs text-gray-500 py-2">No hi ha documents indexats.</div>
                    )}
                    {!loading && !error && files && files.length > 0 && (
                        <ul className="divide-y divide-gray-100">
                            {files.map((file) => {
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
                                                <div className="text-gray-900 font-medium truncate flex items-center gap-2">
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
                                                    onClick={async (e) => {
                                                        e.stopPropagation()
                                                        const ok = confirm('Eliminar aquest fitxer de l\'índex?')
                                                        if (!ok) return
                                                        try {
                                                            await window.rag.deleteFile(p)
                                                            await fetchFiles()
                                                        } catch (err) {
                                                            console.error('Failed to delete indexed file', err)
                                                        }
                                                    }}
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
                </div>
            </div>
        </div>
    )
}

// TODO: Handle arxius que ja no es troben en local però estan en l'índex
