import { useAtom, useAtomValue } from "jotai"

import { ContentCopy, Search } from "@mui/icons-material"
import { ragFilesAtom, selectedCitationAtom } from "@/stores/rag"
import { getLastFolder } from "@renderer/func"


export const FragmentViewer = () => {

    const [selectedCitation] = useAtom(selectedCitationAtom)
	const ragFiles = useAtomValue(ragFilesAtom)

	const handleCopyContent = async () => {
		try {
			await navigator.clipboard.writeText(selectedCitation?.content || '')
		} catch {}
	}

	const handleOpenFile = async () => {
		try {
			const name = selectedCitation?.name || ''
			const match = (ragFiles || []).find(f => getLastFolder(f.path) === name)
			if (match) await window.files.openPath(match.path)
		} catch {}
	}

    if (!selectedCitation) return null

    return (
		<div className="h-full flex flex-col min-h-0 py-2">
			<div className="flex items-center justify-between gap-2 flex-shrink-0">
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
						onClick={() => handleCopyContent()}
					>
						<ContentCopy fontSize="small" />
					</button>
					<button
						type="button"
						className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-40 disabled:hover:text-gray-400"
						onClick={() => handleOpenFile()}
					>
						<Search fontSize="small" />
					</button>
				</div>
			</div>
			<pre className="mt-3 bg-gray-50 border rounded p-3 whitespace-pre-wrap overflow-y-auto overflow-x-hidden flex-1">
				{selectedCitation.content}
			</pre>
        </div>
    )
}
