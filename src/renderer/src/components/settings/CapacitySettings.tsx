import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSetAtom } from 'jotai'

import { PriorityHigh } from '@mui/icons-material'
import { DEFAULT_CONTEXT_CAP, DEFAULT_MAX_LOADED_MODELS, MAX_MAX_LOADED_MODELS } from '@shared/constants'
import { formatBytes } from '@/func'
import { refreshModelStatusAtom } from '@/stores/models'

import { InfoToast } from '@/components/ui'
import { SettingsSelector, SettingsSlider } from '@/components/settings/SettingsUtilities'


export const CapacitySettings = () => {

    const refreshModelStatus = useSetAtom(refreshModelStatusAtom)
    
    const [contextCap, setContextCap] = useState<number>(DEFAULT_CONTEXT_CAP)
    const [maxModels, setMaxModels] = useState<number>(DEFAULT_MAX_LOADED_MODELS)
    const [savedMaxModels, setSavedMaxModels] = useState<number>(DEFAULT_MAX_LOADED_MODELS)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [toastMessage, setToastMessage] = useState<string | null>(null)

    const selectedMaxModels = useCallback((v: number) => Math.max(1, Math.min(MAX_MAX_LOADED_MODELS, v)), [])
    const isSaveDisabled = isSaving || maxModels === savedMaxModels
    const saveButtonLabel = isSaving ? 'Guardant…' : 'Guardar'

    const contextCapOptions = useMemo(() => ([
        256 * 1024 * 1024,          // 256 MB
        512 * 1024 * 1024,          // 512 MB
        1 * 1024 * 1024 * 1024,     // 1 GB
        2 * 1024 * 1024 * 1024,     // 2 GB
        4 * 1024 * 1024 * 1024,     // 4 GB
        20 * 1024 * 1024 * 1024,    // 20 GB
        50 * 1024 * 1024 * 1024,    // 50 GB
    ]), [])

    const loadContextCap = useCallback(async () => {
        try {
            const set = await window.settings.get()
            if (set?.ContextCapBytes && typeof set.ContextCapBytes === 'number') {
                setContextCap(set.ContextCapBytes)
            }
            if (set?.maxLoadedModels && typeof set.maxLoadedModels === 'number') {
                const num = selectedMaxModels(set.maxLoadedModels)
                setMaxModels(num)
                setSavedMaxModels(num)
            }
        } catch (e) {
            console.error('Error loading settings:', e)
        }
    }, [selectedMaxModels])

    useEffect(() => {
        loadContextCap()
    }, [loadContextCap])

    const handleSaveMaxModels = useCallback(async () => {
        const num = selectedMaxModels(maxModels)
        setIsSaving(true)
        try {
            await window.settings.update({ maxLoadedModels: num })
            const unloaded: string[] = await (window.models as any).enforceLimit(num)
            await refreshModelStatus()
            setSavedMaxModels(num)
            if (Array.isArray(unloaded) && unloaded.length > 0) {
                const msg = unloaded.length === 1
                    ? `El model ${unloaded[0]} s'ha descarregat`
                    : `S'han descarregat ${unloaded.length} models`
                setToastMessage(msg)
                setTimeout(() => setToastMessage(null), 2500)
            }
        } catch (err) {
            console.error('Error applying max models setting:', err)
        } finally {
            setIsSaving(false)
        }
    }, [selectedMaxModels, maxModels, refreshModelStatus])

    return (
        <div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <SettingsSelector
                label="Límit de context de RAG"
                description="Màxima capacitat d'espai dels documents indexats de la funcionalitat de RAG."
                options={contextCapOptions.map(bytes => {
                    let label = formatBytes(bytes)
                    if (bytes === 20 * 1024 * 1024 * 1024 || bytes === 50 * 1024 * 1024 * 1024) {
                        label += ' (especial)'
                    }
                    return {
                        value: bytes,
                        label
                    }
                })}
                selectedValue={contextCap}
                onChange={(val) => {
                    const next = Number(val)
                    setContextCap(next)
                    window.settings.update({ ContextCapBytes: next }).catch((err) => {
                        console.error('Error saving settings:', err)
                    })
                }}
            />

            <SettingsSlider
                label="Models carregats simultàniament"
                description="Nombre màxim de models carregats en memòria."
                min={1}
                max={MAX_MAX_LOADED_MODELS}
                step={1}
                value={maxModels}
                onChange={(next) => {
                    const num = selectedMaxModels(next)
                    setMaxModels(num)
                }}
                onSave={handleSaveMaxModels}
                showSaveButton
                saveDisabled={isSaveDisabled}
                saveLabel={saveButtonLabel}
            />

            {toastMessage && (
                <InfoToast
                    message={toastMessage}
                    icon={<PriorityHigh fontSize="small" className="text-orange-600" />}
                />
            )}
        </div>
    )
}
