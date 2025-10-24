import { KeyboardArrowDown } from '@mui/icons-material'

type SettingsSelectorProps = {
    label: string
    description?: string
    value: string
    className?: string
}

type SettingsToggleProps = {
	checked: boolean
	onChange: (next: boolean) => void
	label: string
	description?: string
	className?: string
}

export const SettingsSelector = ({ label, description, value, className }: SettingsSelectorProps) => {
    return (
        <div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <div className="py-3">
                <div className="text-sm font-medium text-gray-600">{label}</div>
                {description && (
                    <p className="text-xs text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
                )}
            </div>
            <div className="py-3">
                <div className="inline-flex items-center gap-1 px-1 py-0.5 text-sm text-gray-700 select-none cursor-default">
                    <span>{value}</span>
                    <KeyboardArrowDown className="text-gray-500" fontSize="small" />
                </div>
            </div>
        </div>
    )
}

export const SettingsToggle = ({ checked, onChange, label, description, className }: SettingsToggleProps) => {
    return (
        <div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <div className="py-3">
                <div className="text-sm font-medium text-gray-600">{label}</div>
                {description && (
                    <p className="text-xs text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
                )}
            </div>
            <div className="py-3">
                <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => onChange(!checked)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${checked ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                    <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0'}`}
                    />
                </button>
            </div>
        </div>
    )
}


