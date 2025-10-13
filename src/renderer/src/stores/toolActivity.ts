import { atom } from 'jotai'
import { AgentStatus } from '@shared/types'


export interface ToolHistoryItem {
    name: string
    startedAt: number
    endedAt?: number
}

export const toolHistoryAtom = atom<ToolHistoryItem[]>([])
export const completedToolHistoryAtom = atom((get) => (
    get(toolHistoryAtom).filter(h => 
        typeof h.startedAt === 'number' && 
        typeof h.endedAt === 'number' && 
        h.endedAt >= h.startedAt
    )
))

export const activeToolAtom = atom<{ name: string; startedAt: number } | null>((get) => {
    const history = get(toolHistoryAtom)
    const last = history[history.length - 1]
    if (last && last.endedAt === undefined) {
        return { name: last.name, startedAt: last.startedAt }
    }
    return null
})

export const startListeningToolActivityAtom = atom<null, [], () => void>(null, (get, set) => {
    const unsubscribe = window.toolActivity.subscribe((payload: any) => {
        if (!payload || payload.type !== 'tool_active') return
        const name = payload.name as string | null
        const now = Date.now()
        const history = get(toolHistoryAtom)
        const last = history[history.length - 1]
        if (name) {
            const started = payload.startedAt ?? now
            if (last && last.endedAt === undefined) {
                const closedLast: ToolHistoryItem = { ...last, endedAt: now }
                set(toolHistoryAtom, [...history.slice(0, -1), closedLast, { name, startedAt: started }])
            } else {
                set(toolHistoryAtom, [...history, { name, startedAt: started }])
            }
        } else {
            if (last && last.endedAt === undefined) {
                const closedLast: ToolHistoryItem = { ...last, endedAt: now }
                set(toolHistoryAtom, [...history.slice(0, -1), closedLast])
            }
        }
    })
    return unsubscribe
})


// Agent steps (to show under generating)
export type AgentStep = AgentStatus & { timestamp: number }

export const agentStepsAtom = atom<AgentStep[]>([])

export const clearAgentStepsAtom = atom<null, [], void>(null, (_get, set) => {
    set(agentStepsAtom, [])
})

export const pushAgentStepAtom = atom<null, [AgentStatus], void>(
    null,
    (get, set, status: AgentStatus) => {
        const steps = get(agentStepsAtom)
        const next = [...steps, { ...status, timestamp: Date.now() }]
        set(agentStepsAtom, next)
    }
)

