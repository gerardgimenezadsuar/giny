import { useAtom } from "jotai"
import { selectedCitationAtom } from "@renderer/stores/rag"


export const FragmentViewer = () => {

    const [selectedCitation] = useAtom(selectedCitationAtom)

    if (!selectedCitation) return null

    return (
        <div className="py-2">
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div className="min-w-0">
                        <div className="text-base font-medium text-gray-800 truncate">
                            {selectedCitation.name || "Document sense títol"}
                        </div>
                    </div>
                    <span className="items-center text-sm text-gray-500">
                        <span>Fragment: {selectedCitation.chunkIndex}</span>
                    </span>
                </div>
                <pre className="bg-gray-50 border rounded p-3 whitespace-pre-wrap overflow-y-auto overflow-x-hidden">
                    {selectedCitation.content}
                </pre>
            </div>
        </div>
    )
}