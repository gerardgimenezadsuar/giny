import { useAtom, useAtomValue } from "jotai"
import { ragFilesAtom, selectedCitationAtom } from "@renderer/stores/rag"
import { ContentCopy, InsertDriveFile, Search } from "@mui/icons-material"


export const FragmentViewer = () => {

    const [selectedCitation] = useAtom(selectedCitationAtom)
	const ragFiles = useAtomValue(ragFilesAtom)

    if (!selectedCitation) return null

    return (
        <div className="py-2">
            <div className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<div className="flex-1 min-w-0 flex items-center gap-2">
						<div className="text-base font-medium text-gray-800 truncate">
							{selectedCitation.name || "Document sense títol"}
						</div>
						<span className="items-center text-sm text-gray-500">
                            ({selectedCitation.chunkIndex})
                        </span>
					</div>
					<div className="flex items-center gap-2">
						<button
							type="button"
							className="text-gray-400 hover:text-gray-600 transition-colors"
							onClick={async () => {
								try {
									await navigator.clipboard.writeText(selectedCitation.content || '')
								} catch {}
							}}
						>
							<ContentCopy fontSize="small" />
						</button>
						<button
							type="button"
							className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-40 disabled:hover:text-gray-400"
							onClick={async () => {
								try {
									const name = selectedCitation.name || ''
									const match = (ragFiles || []).find(f => (f.path.split(/[\\\/]/).pop() || '') === name)
									if (match) await window.files.openPath(match.path)
								} catch {}
							}}
						>
							<Search fontSize="small" />
						</button>
					</div>
				</div>
                <pre className="bg-gray-50 border rounded p-3 whitespace-pre-wrap overflow-y-auto overflow-x-hidden">
                    {selectedCitation.content}
                </pre>
            </div>
        </div>
    )
}
