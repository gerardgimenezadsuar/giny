import { useMemo } from 'react'
import { useAtomValue } from 'jotai'
import { agentStepsAtom } from '@renderer/stores/toolActivity'
import { ragEnabledAtom } from '@renderer/stores/app'


type ToolState = 'running' | 'success' | 'error'

interface ToolItem {
    id: string
    name: string
    state: ToolState
    startedAt?: number
    endedAt?: number
    lastMessage?: string
}

interface AssistantActivityBubbleProps {
    tools?: ToolItem[]
}

export const AssistantActivityBubble = ({ tools = [] }: AssistantActivityBubbleProps) => {

    const currentRunning = (() => {
        for (let i = tools.length - 1; i >= 0; i--) {
            if (tools[i].state === 'running') return tools[i]
        }
        return null
    })()

    const agentSteps = useAtomValue(agentStepsAtom)
    const ragEnabled = useAtomValue(ragEnabledAtom)

    const statusText = useMemo(() => {
        if (currentRunning?.name) {
            return `Utilitzant ${currentRunning.name}...`
        }

        if (ragEnabled && agentSteps.length > 0) {
            const last = agentSteps[agentSteps.length - 1] as any
            const details = last?.details || {}
            if (last?.type === 'rag') {
                const fn = Array.isArray(details.functionNames) ? details.functionNames : []
                if (details.step === 1) {
                    if (fn.length > 0) {
                        const first = fn[0] as string
                        const dir = first.split(/[/\\]/).slice(0, -1).join('/')
                        return dir ? `Cercant context al directori ${dir}...` : `Cercant context rellevant...`
                    }
                    return `Cercant context rellevant...`
                }
                if (details.step === 2 && typeof details.chunksUsed === 'number') {
                    return `S'han trobat ${details.chunksUsed} fragments`
                }
                if (details.step === 3) {
                    return `Afegint context al prompt`
                }
            }
        }
        // fallback message
        return `Generant resposta...`
    }, [currentRunning?.name, ragEnabled, agentSteps])

    return ( 
        <div className="py-2">
            <div className="flex items-center gap-1 text-gray-400 mt-0.5">
                <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <div className="text-xs pt-2 text-gray-600 italic">
                <span>{statusText}</span>
            </div>
        </div>
    )
}