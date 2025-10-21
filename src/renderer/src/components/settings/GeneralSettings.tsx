import { useEffect, useState } from 'react'
import { Visibility, VisibilityOff, CheckCircleOutline, Key } from '@mui/icons-material'
import { InfoToast } from '../ui'
import { SettingsSelector, SettingsToggle } from './SettingsUtilities'


export const GeneralSettings = () => {

    const [language] = useState<string>('Català')
	const [apiKey, setApiKey] = useState<string>('')
	const [showApiKey, setShowApiKey] = useState<boolean>(false)
	const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(false)
	const [showSavedToast, setShowSavedToast] = useState<boolean>(false)
    
    useEffect(() => {
        (async () => {
            try {
                const existing = await window.api.getApiKey()
                if (existing) setApiKey(existing)
            } catch (e) {
                console.error('Error loading API key:', e)
            }
        })()
    }, [])

	return (
		<div className="grid gap-x-8" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
			<SettingsSelector label="Idioma" value={language} />
			<SettingsSelector
				label="Idioma parlat"
				description="Indica l'idioma amb què parlaràs amb el model per millorar la precisió de les respostes."
				value="Català"
			/>
			<div className="my-4 col-span-2 border-b border-gray-200" />

			{/* OpenAI API Key */}
			<div className="col-span-2">
				<div className="grid items-start gap-x-8 gap-y-1" style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
					<div className="py-3">
						<div className="text-sm font-medium text-gray-600">Clau API d&apos;OpenAI</div>
						<p className="text-xs text-gray-500 max-w-[60ch] pr-6 mt-1">Utilitza openAI per indexar documents i fer cerques semàntiques.</p>
					</div>
					<div className="py-3">
						<div className="flex items-center gap-3">
							<div className="relative flex-1">
								<input
									type={showApiKey ? 'text' : 'password'}
									value={apiKey}
									onChange={(e) => setApiKey(e.target.value)}
									placeholder="sk- . . ."
									aria-label="Clau API d'OpenAI"
									className={`w-full pr-10 py-2 text-sm text-gray-900
										bg-transparent border-0 border-b-2 border-gray-300
										focus:outline-none focus:ring-0 focus:border-blue-700
										placeholder:text-gray-400 transition-all duration-150
									`}
								/>
								<button
									type="button"
									aria-label={showApiKey ? 'Amaga clau' : 'Mostra clau'}
									onClick={() => setShowApiKey(v => !v)}
									className="absolute inset-y-0 right-0 flex items-center pr-2 text-gray-400 hover:text-gray-600"
								>
									{showApiKey ? (
										<VisibilityOff fontSize="small" />
									) : (
										<Visibility fontSize="small" />
									)}
								</button>
							</div>
						<button
							type="button"
							className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors cursor-pointer px-2 py-1"
							onClick={async () => {
								try {
									const ok = await window.api.setApiKey(apiKey)
									if (ok) {
										setShowSavedToast(true)
										setTimeout(() => setShowSavedToast(false), 2000)
									}
								} catch (e) {
									console.error('Error saving API key:', e)
								}
							}}
						>
							Guardar
						</button>
						</div>
					</div>
                </div>
            </div>
			<SettingsToggle
                label='Notificacions'
                checked={notificationsEnabled}
                onChange={setNotificationsEnabled}
                description='Rep notificacions quan el model hagi acabat la resposta'
            />

			{showSavedToast && (
				<InfoToast
					message="Clau API guardada"
					icon={<Key fontSize="small" className="text-green-600" />}
				/>
			)}
		</div>
	)
}
