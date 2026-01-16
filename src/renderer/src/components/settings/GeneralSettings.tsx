import { useEffect, useState } from 'react'
import { DEFAULT_RAG_TOP_K, MAX_RAG_TOP_K, MIN_RAG_TOP_K } from '@shared/constants'
import { SettingsSelector, SettingsToggle, SettingsSlider } from '@/components/settings/SettingsUtilities'


export const GeneralSettings = () => {

    const [language] = useState<string>('Català')
	const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true)
	const [ragTopK, setRagTopK] = useState<number>(DEFAULT_RAG_TOP_K)
	const [savedRagTopK, setSavedRagTopK] = useState<number>(DEFAULT_RAG_TOP_K)
	const [isSavingRag, setIsSavingRag] = useState<boolean>(false)

	useEffect(() => {
		(async () => {
			try {
				const s = await window.settings.get()
				if (typeof s?.notificationsEnabled === 'boolean') {
					setNotificationsEnabled(s.notificationsEnabled)
				}
				if (s?.ragTopK && typeof s.ragTopK === 'number') {
					setRagTopK(s.ragTopK)
					setSavedRagTopK(s.ragTopK)
				}
			} catch (e) {
				console.error('Error loading settings (ragTopK/notifications):', e)
			}
		})()
	}, [])

	const nextRagTopK = (v: number) => Math.max(MIN_RAG_TOP_K, Math.min(MAX_RAG_TOP_K, v))
	const isSaveDisabled = isSavingRag || ragTopK === savedRagTopK
	const saveLabel = isSavingRag ? 'Guardant…' : 'Guardar'

	const handleSaveRagTopK = async () => {
		const next = nextRagTopK(ragTopK)
		setIsSavingRag(true)
		try {
			await window.settings.update({ ragTopK: next })
			setSavedRagTopK(next)
		} catch (err) {
			console.error('Error saving ragTopK:', err)
		} finally {
			setIsSavingRag(false)
		}
	}

	return (
		<div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>

			<SettingsSelector label="Idioma" value={language}/>

			<div className="my-4 col-span-2 border-b border-gray-200" />
			<SettingsSlider
				label="Fragments RAG a recuperar"
				description="Nombre de fragments a recuperar per consulta (k)."
				min={MIN_RAG_TOP_K}
				max={MAX_RAG_TOP_K}
				step={1}
				value={ragTopK}
				onChange={(next) => setRagTopK(nextRagTopK(next))}
				showSaveButton
				saveDisabled={isSaveDisabled}
				saveLabel={saveLabel}
				onSave={handleSaveRagTopK}
			/>
			{ragTopK >= 8 && (
				<p className="col-span-2 text-xs text-red-600 mb-2">
					Valors tan elevats estan pensats per a ocasions especials i poden augmentar el temps de resposta i el consum de recursos.
				</p>
			)}
			
			<SettingsToggle
                label='Notificacions'
                checked={notificationsEnabled}
                onChange={async (next) => {
					setNotificationsEnabled(next)
					try {
						await window.settings.update({ notificationsEnabled: next })
					} catch (err) {
						console.error('Error saving notificationsEnabled:', err)
					}
				}}
                description='Rep notificacions quan finalitzi el procés (respostes o indexat)'
            />
		</div>
	)
}
