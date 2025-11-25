import { useEffect, useMemo, useState } from 'react'
import { useAtom, useSetAtom } from 'jotai'

import { ModelConfig } from '@shared/types'
import { MODEL_DEFAULTS } from '@shared/constants'
import { availableModelsAtom, selectedModelAtom, fetchAvailableModelsAtom } from '@/stores/models'

import { SettingsSelector, SettingsSlider } from '@/components/settings/SettingsUtilities'
import { ModelsList } from '@/components/settings/ModelsList'
import { ModelDownloader } from '@/components/settings/ModelDownloader'


export const ModelsSettings = () => {

	const [availableModels] = useAtom(availableModelsAtom)
	const [selectedModel] = useAtom(selectedModelAtom)
	const fetchModels = useSetAtom(fetchAvailableModelsAtom)

	const [target, setTarget] = useState<string>('all') // 'all' | 'selected' | `model:${id}`
	const [editModelId, setEditModelId] = useState<string | null>(null)
	const [config, setConfig] = useState<ModelConfig>(MODEL_DEFAULTS)
	const [globalConfig, setGlobalConfig] = useState<ModelConfig>(MODEL_DEFAULTS)
	const [modelConfigs, setModelConfigs] = useState<Record<string, ModelConfig>>({})

	useEffect(() => {
		fetchModels().catch(() => {})
	}, [fetchModels])

	useEffect(() => {
		(async () => {
			try {
				const s = await window.settings.get()
				if (s?.globalModelConfig) {
					setGlobalConfig(s.globalModelConfig as ModelConfig)
				}
				if (s?.modelConfigs) {
					setModelConfigs(s.modelConfigs as Record<string, ModelConfig>)
				}
				if (s?.modelConfigMode === 'global') {
					setTarget('all')
				} else if (s?.modelConfigMode === 'perModel') {
					if (selectedModel?.id) {
						setTarget('selected')
					} else {
						setTarget('all')
					}
				} else {
					setTarget(selectedModel?.id ? 'selected' : 'all')
				}
			} catch (e) {
				console.error('Error carregant configuració de models:', e)
			}
		})()
	}, [selectedModel?.id])

	// Mantain editModelId in sync with target
	useEffect(() => {
		if (target === 'all') {
			setEditModelId(null)
		} else if (target === 'selected') {
			setEditModelId(selectedModel?.id || null)
		} else if (target.startsWith('model:')) {
			setEditModelId(target.split(':')[1] || null)
		}
	}, [target, selectedModel?.id])

	// Compute displayed config when mode or selection changes
	useEffect(() => {
		if (target === 'all') {
			setConfig(globalConfig)
		} else if ((target === 'selected' || target.startsWith('model:')) && editModelId) {
			const cfg = modelConfigs[editModelId] || globalConfig || MODEL_DEFAULTS
			setConfig(cfg)
		}
	}, [target, editModelId, globalConfig, modelConfigs])

	const scopeOptions = useMemo<{ value: string; label: string; disabled?: boolean }[]>(() => {
		return [
			{ value: 'all', label: 'Tots els models' },
			...(selectedModel?.id ? [{ value: 'selected', label: 'Model seleccionat' }] : []),
			...(availableModels.length > 0
				? [
					...availableModels.map((m) => ({ value: `model:${m.id}`, label: m.name })),
				]
				: []
			),
		]
	}, [availableModels, selectedModel?.id])

	const persistGlobal = async (next: ModelConfig) => {
		setGlobalConfig(next)
		try {
			await window.settings.update({ globalModelConfig: next, modelConfigMode: 'global' })
		} catch (e) {
			console.error('Error guardant globalModelConfig:', e)
		}
	}

	const persistPerModel = async (modelId: string, next: ModelConfig) => {
		const nextMap = { ...modelConfigs, [modelId]: next }
		setModelConfigs(nextMap)
		try {
			await window.settings.update({ modelConfigs: nextMap, modelConfigMode: 'perModel' })
		} catch (e) {
			console.error('Error guardant modelConfigs:', e)
		}
	}

	const handleChange = (partial: Partial<ModelConfig>) => {
		const next: ModelConfig = { ...config, ...partial }
		setConfig(next)
		if (target === 'all') {
			persistGlobal(next)
		} else if ((target === 'selected' || target.startsWith('model:')) && editModelId) {
			persistPerModel(editModelId, next)
		}
	}

	const handleReset = () => {
		if (target === 'all') {
			setConfig(MODEL_DEFAULTS)
			persistGlobal(MODEL_DEFAULTS)
		} else if ((target === 'selected' || target.startsWith('model:')) && editModelId) {
			setConfig(MODEL_DEFAULTS)
			persistPerModel(editModelId, MODEL_DEFAULTS)
		}
	}

	return (
		<div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
			<div className="col-span-2 mb-4">
				<ModelDownloader />
			</div>
			<SettingsSelector
				label="Àmbit de configuració"
				description="Selecciona si vols aplicar a tots, al model seleccionat o a un model concret."
				options={scopeOptions}
				selectedValue={target}
				onChange={(v) => {
					setTarget(v as string)
					if (v === 'all') window.settings.update({ modelConfigMode: 'global' }).catch(() => {})
				}}
			/>

			<SettingsSlider
				label="Temperatura"
				description="Controla la creativitat de les respostes."
				min={0}
				max={2}
				step={0.1}
				value={Number(config.temperature.toFixed(2))}
				onChange={(v) => handleChange({ temperature: v })}
				displayValue={(v) => v.toFixed(2)}
			/>

			<SettingsSlider
				label="Top P"
				description="Percentatge de probabilitat considerada per seleccionar les paraules."
				min={0}
				max={1}
				step={0.05}
				value={Number(config.topP.toFixed(2))}
				onChange={(v) => handleChange({ topP: v })}
				displayValue={(v) => v.toFixed(2)}
			/>

			<SettingsSlider
				label="Top K"
				description="Número de paraules candidates considerades."
				min={0}
				max={100}
				step={1}
				value={config.topK}
				onChange={(v) => handleChange({ topK: v })}
			/>

			<SettingsSlider
				label="Màx. Tokens"
				description="Límit de tokens generats per resposta."
				min={128}
				max={8192}
				step={64}
				value={config.maxTokens}
				onChange={(v) => handleChange({ maxTokens: v })}
			/>

			<div className="py-3">
                <button
                    type="button"
                    onClick={handleReset}
                    className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors cursor-pointer underline-offset-2 hover:underline active:text-blue-700"
                >
                    Restableix valors per defecte
                </button>
            </div>

            {availableModels.length > 0 && (
            <>
                <div className="my-4 col-span-2 border-b border-gray-200" />
                <ModelsList/>
            </>
            )}
		</div>
	)
}
