import { useCallback, useEffect, useMemo, useState } from 'react'

import { formatBytes } from '@renderer/func'
import { DEFAULT_CONTEXT_CAP } from '@shared/constants'

import { SettingsSelector } from './SettingsUtilities'


export const CapacitySettings = () => {

    const [contextCap, setContextCap] = useState<number>(DEFAULT_CONTEXT_CAP)

    const contextCapOptions = useMemo(() => ([
        256 * 1024 * 1024,          // 256 MB
        512 * 1024 * 1024,          // 512 MB
        1 * 1024 * 1024 * 1024,     // 1 GB
        2 * 1024 * 1024 * 1024,     // 2 GB
        4 * 1024 * 1024 * 1024,     // 4 GB
    ]), [])

    const loadContextCap = useCallback(async () => {
        try {
            const s = await window.settings.get()
            if (s?.ContextCapBytes && typeof s.ContextCapBytes === 'number') {
                setContextCap(s.ContextCapBytes)
            }
        } catch (e) {
            console.error('Error loading settings:', e)
        }
    }, [])

    useEffect(() => {
        loadContextCap()
    }, [loadContextCap])

    return (
        <div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <SettingsSelector
                label="Límit de context de RAG"
                description="Màxima capacitat d'espai dels documents indexats de la funcionalitat de RAG."
                options={contextCapOptions.map(bytes => ({ 
                    value: bytes, 
                    label: formatBytes(bytes) 
                }))}
                selectedValue={contextCap}
                onChange={(val) => {
                    const next = Number(val)
                    setContextCap(next)
                    window.settings.update({ ContextCapBytes: next }).catch((err) => {
                        console.error('Error saving settings:', err)
                    })
                }}
            />

            <SettingsSelector
                label="Límit de cerques web"
                description="Restringeix el nombre de cerques pel Web Search per sessió."
                value="Limitat"
            />

            <SettingsSelector
                label="Ús de GPU"
                description="Defineix un límit d'ús de la GPU per a tasques intensives."
                value="Moderat"
            />
        </div>
    )
}
