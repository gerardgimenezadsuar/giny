import { useEffect, useMemo, useState } from 'react'
import { useAtomValue } from 'jotai'

import { agentStepsAtom } from '@/stores/toolActivity'
import { ragEnabledAtom } from '@/stores/app'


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
    waitingForAnswer?: boolean
}

const THINKING_MESSAGES = [
    'Preparant la resposta...',
    'Encara treballant-hi, un moment...',
    'Organitzant els punts principals...',
    'Aprofitant el context rellevant...'
]

export const AssistantActivityBubble = ({ tools = [], waitingForAnswer = false }: AssistantActivityBubbleProps) => {

    const currentRunning = (() => {
        for (let i = tools.length - 1; i >= 0; i--) {
            if (tools[i].state === 'running') return tools[i]
        }
        return null
    })()

    const agentSteps = useAtomValue(agentStepsAtom)
    const ragEnabled = useAtomValue(ragEnabledAtom)
    const [tickerIndex, setTickerIndex] = useState(0)

    useEffect(() => {
        if (!waitingForAnswer) {
            setTickerIndex(0)
            return
        }
        const interval = window.setInterval(() => {
            setTickerIndex((prev) => (prev + 1) % THINKING_MESSAGES.length)
        }, 1600)
        return () => clearInterval(interval)
    }, [waitingForAnswer])

    const tickerMessage = waitingForAnswer ? THINKING_MESSAGES[tickerIndex] : null

    const toBaseName = (p: string) => p.split(/[/\\]/).pop() || p

    const contextPreview = useMemo(() => {

        if (!ragEnabled || agentSteps.length === 0) return []
        const latestWithFiles = [...agentSteps].reverse().find((s) => {
            const details: any = (s as any).details
            return (
                (Array.isArray(details?.fileInfos) && details.fileInfos.length > 0) ||
                (Array.isArray(details?.functionNames) && details.functionNames.length > 0)
            )
        })

        if (!latestWithFiles) return []

        const details: any = (latestWithFiles as any).details || {}
        const fileInfos = Array.isArray(details.fileInfos) ? details.fileInfos : []
        const functionNames = Array.isArray(details.functionNames) ? details.functionNames : []
        const basePreview = fileInfos.length > 0 ? fileInfos : functionNames.map((p) => ({ name: toBaseName(p) }))
        
        return basePreview.slice(0, 3).map((f: any) => ({
            name: f.name ?? toBaseName(f.filePath || ''),
            weight: typeof f.weight === 'number' ? f.weight : (typeof f.similarity === 'number' ? f.similarity : undefined),
            snippet: f.snippet || (typeof f.content === 'string' ? f.content.slice(0, 140) : '')
        }))
    }, [agentSteps, ragEnabled])

    const statusText = useMemo(() => {
        
        if (currentRunning?.name) {
            return `Utilitzant ${currentRunning.name}...`
        }

        if (agentSteps.length > 0) {
            const last = agentSteps[agentSteps.length - 1] as any
            const details = last?.details || {}
            if (last?.type === 'function_call') {
                if (typeof last.message === 'string' && last.message.trim().length > 0) {
                    return last.message
                }
                const fnName = details.functionName || details.toolName
                return fnName ? `Executant la funció ${fnName}...` : 'Executant una funció...'
            }

            if (ragEnabled && last?.type === 'rag') {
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
            <div className="text-sm pt-2 text-gray-600 italic">
                <span>{statusText}</span>
                {tickerMessage && (
                    <div className="text-xs text-gray-500 mt-1">{tickerMessage}</div>
                )}
            </div>
            {contextPreview.length > 0 && (
                <div className="mt-3 border border-gray-200 bg-gray-50 rounded-xl p-3 text-xs text-gray-600">
                    <div className="text-gray-500 font-semibold mb-1">Context trobat</div>
                    <ul className="space-y-1">
                        {contextPreview.map((f, idx) => (
                            <li key={`${f.name}-${idx}`} className="leading-snug">
                                <div className="flex justify-between gap-2">
                                    <span className="font-medium text-gray-700">{f.name}</span>
                                    {typeof f.weight === 'number' && (
                                        <span className="text-gray-400">{f.weight.toFixed(2)}</span>
                                    )}
                                </div>
                                {f.snippet && (
                                    <div className="text-gray-500">"{f.snippet}..."</div>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}
