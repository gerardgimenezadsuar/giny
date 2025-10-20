import { useState } from 'react'
import { Visibility, VisibilityOff } from '@mui/icons-material'
import { SettingsSelector, SettingsToggle } from './SettingsUtilities'


export const GeneralSettings = () => {

    const [language] = useState<string>('Català')
	const [apiKey, setApiKey] = useState<string>('')
	const [showApiKey, setShowApiKey] = useState<boolean>(false)
	const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(false)
    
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
						<div className="relative">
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
                    </div>
                </div>
            </div>
            <SettingsToggle
                label='Notificacions'
                checked={notificationsEnabled}
                onChange={setNotificationsEnabled}
                description='Rep notificacions quan el model hagi acabat la resposta'
            />
		</div>
	)
}
