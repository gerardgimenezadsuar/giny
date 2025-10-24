import { useMemo } from 'react'
import { useSetAtom, useAtomValue } from 'jotai'
import { AgentStatus, ContextFile } from '@shared/types'
import { docPanelActiveTabAtom, docPanelOpenAtom } from '@renderer/stores/app';
import { selectedCitationAtom } from '@renderer/stores/rag';


interface AgentStepsMessageProps {
    steps?: (AgentStatus & { timestamp: number })[]
    contextFiles?: ContextFile[]
}

export const AgentStepsMessage = ({ steps = [], contextFiles = [] }: AgentStepsMessageProps) => {

	const setDocPanelOpen = useSetAtom(docPanelOpenAtom)
	const setDocPanelTab = useSetAtom(docPanelActiveTabAtom)
	const setSelectedCitation = useSetAtom(selectedCitationAtom)
    const selectedCitation = useAtomValue(selectedCitationAtom)

    const getCitationKey = (c: Partial<ContextFile> | any) => {
        if (c && c.index !== undefined && c.index !== null && c.index !== '') {
            return `i:${c.index}`
        }
        const name = c?.name ?? ''
        const chunkPart = c?.chunkIndex ?? 'u'
        return `n:${name}|c:${chunkPart}`
    }

    const selectedKey = useMemo(() => (
        selectedCitation ? getCitationKey(selectedCitation) : null
    ), [selectedCitation])

    const handleOpenCitation = (f: ContextFile) => {
		const content = f.content || f.snippet || ''
		if (!content) return
        setSelectedCitation({ content, name: f.name, chunkIndex: f.chunkIndex, index: (f as any).index })
		setDocPanelTab(2)
		setDocPanelOpen(true)
	}

	if (contextFiles.length > 0) {
		return (
			<div className="mt-4 max-w-3xl">
				<span className="text-gray-600 font-medium">Fragments de text rellevants:</span>
				<ol className="text-xs text-gray-600 list-none">
                    {contextFiles.map((f, idx) => (
					<li 
						key={`${f.name}-${idx}`} 
						className="group border-2 border-gray-200 rounded-md p-1.5 bg-gray-50 mt-1 flex 
						    flex-col gap-2 cursor-pointer hover:bg-gray-100 transition-colors 
							aria-selected:border-blue-300 aria-selected:bg-blue-50"
                        aria-selected={selectedKey !== null && getCitationKey(f) === selectedKey}
						onClick={() => handleOpenCitation(f)}>
							<div className="flex items-start gap-2">
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-lg 
                                    bg-gray-200 text-gray-700 text-xs font-medium group-aria-selected:bg-blue-600 group-aria-selected:text-white">{idx + 1}
								</span>
								<span className="font-medium">{f.name}</span>
							</div>
							{f.snippet && (
								<span className="border-l-2 border-gray-300 pl-2 italic">{f.snippet}...</span>
							)}
						</li>
					))}
				</ol>
			</div>
		)
	}

	if (steps.length === 0) return null

	const latestWithFiles = [...steps].reverse().find((s) => {
		const details: any = (s as any).details
		return (
			(Array.isArray(details?.functionNames) && details.functionNames.length > 0) ||
			typeof details?.chunksUsed === 'number' ||
			(Array.isArray(details?.fileInfos) && details.fileInfos.length > 0)
		)
	})

	const functionNames = ((((latestWithFiles as any)?.details)?.functionNames) || []) as string[]
    const fileInfos = ((((latestWithFiles as any)?.details)?.fileInfos) || []) as ContextFile[]

	const toBaseName = (p: string) => p.split(/[\\\/]/).pop() || p

    const displayFiles: ContextFile[] =
		fileInfos.length > 0
			? fileInfos
			: functionNames.map((p) => ({ name: toBaseName(p) }))

	if (displayFiles.length === 0) return null

	return (
		<div className="mb-2 max-w-3xl">
			<ul className="list-disc list-outside ml-4 text-xs text-gray-600">
				{displayFiles.map((f, idx) => (
					<li key={`${f.name}-${idx}`} className="leading-relaxed">
						<span className="font-medium">{f.name}</span>
						{typeof f.weight === 'number' && (
							<span className="text-xs text-gray-500"> ({f.weight.toFixed(2)})</span>
						)}
					</li>
				))}
			</ul>
		</div>
	)
}
