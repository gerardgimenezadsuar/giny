import { } from 'react'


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

    const hasTools = tools.length > 0
    const currentRunning = (() => {
        for (let i = tools.length - 1; i >= 0; i--) {
            if (tools[i].state === 'running') return tools[i]
        }
        return null
    })()

    return (
        <div className={`flex justify-start`}>
            <div className={`max-w-[75%]`}>
                {!hasTools || !currentRunning ? (
                    <div className={`py-1`}>
                        {/* loading animation */}
                        <div className="flex items-center gap-1 text-gray-400">
                            <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                            <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                    </div>
                ) : (
                    <div className={`py-1`}>
                        <div className="text-[11px] leading-relaxed text-gray-600 italic">
                            <span>Utilitzant {currentRunning.name}</span>
                            <span aria-hidden className="ellipsis">...</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}