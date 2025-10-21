import { CopyBtn } from "../buttons/CopyBtn";
import { CloseBtn } from "../buttons/CloseBtn";
import { FileBtn } from "../buttons/FileBtn";
import { useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { fetchRagFilesAtom, ragErrorAtom, ragFilesAtom, ragLoadingAtom } from "@/stores/rag";
import { Refresh } from '@mui/icons-material'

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

    return (
        <div className="w-2/5 border-l border-gray-200 flex flex-col bg-white">
            <div className="p-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <FileBtn />
                    <div className="flex items-center gap-2">
                        <CopyBtn />
                        <CloseBtn onClick={onClose} />
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col pb-8">
                <div className="px-6 pt-2 pb-2 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <span className="text-md font-semibold text-blue-600 leading-tight">
                            Documents indexats
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-500">{files?.length ?? 0}</span>
                            <button
                                onClick={() => fetchFiles()}
                                className="p-1.5 rounded-md text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                                disabled={loading}
                                aria-label="Actualitzar"
                                title="Actualitzar"
                            >
                                <Refresh fontSize="small" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden text-sm px-6">
                    <div className="py-1" />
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
                            {files.map((f) => {
                                const { dir, name } = splitPath(f)
                                return (
                                    <li key={f} className="py-2 text-gray-700">
                                        <div className="min-w-0 overflow-hidden">
                                            <div className="text-gray-900 text-sm font-medium truncate" title={f}>{name}</div>
                                            {dir && (
                                                <div className="text-xs text-gray-500 break-all">{dir}</div>
                                            )}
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
