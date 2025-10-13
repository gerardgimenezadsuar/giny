import { completedToolHistoryAtom } from '@renderer/stores/toolActivity'
import { useAtomValue } from 'jotai'
import { useMemo } from 'react'


export const ToolHistory = ({ collapsible = false }: { collapsible?: boolean }) => {
    
    const items = useAtomValue(completedToolHistoryAtom)
    const ordered = useMemo(() => [...items].reverse(), [items])
    const formatSecs = (ms: number) => `${Math.max(0, Math.round(ms / 100) / 10)}s`

    if (ordered.length === 0) return null

    const List = () => (
        <div className="mt-1 space-y-0.5">
            {ordered.map((it, idx) => (
                <div key={`${it.name}-${it.startedAt}-${idx}`} className="flex justify-between text-[10px] text-gray-500">
                    <span className="font-medium">{it.name}</span>
                    <span>{formatSecs((it.endedAt! - it.startedAt))}</span>
                </div>
            ))}
        </div>
    )

    if (collapsible) {
        const count = ordered.length
        return (
            <details className="group">
                <summary className="list-none cursor-pointer select-none text-[11px] text-gray-500 hover:text-gray-700">
                    Veure tools utilitzades ({count})
                </summary>
                <List />
            </details>
        )
    }

    return <List />
}


