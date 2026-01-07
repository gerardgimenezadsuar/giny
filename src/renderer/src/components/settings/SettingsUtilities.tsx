import { KeyboardArrowDown } from '@mui/icons-material'


type SettingsOption = { label: string; value: string | number; disabled?: boolean }

type SettingsSelectorProps = {
    label: string
    description?: string
    value?: string
    className?: string
    options?: SettingsOption[]
    selectedValue?: string | number
    onChange?: (value: string | number) => void
}

export const SettingsSelector = ({ label, description, value, className, options, selectedValue, onChange }: SettingsSelectorProps) => {
    return (
        <div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <div className="py-3">
                <div className="font-medium text-gray-600">{label}</div>
                {description && (
                    <p className="text-sm text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
                )}
            </div>
            <div className="py-3">
                {options && options.length > 0 ? (
                    <select
                        value={selectedValue as any}
                        onChange={(e) => onChange?.(isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value))}
                        className="border-b-2 border-gray-300 focus:border-blue-700 bg-transparent outline-none px-1 py-1"
                    >
                        {options.map((opt) => (
                            <option key={String(opt.value)} value={opt.value} disabled={!!opt.disabled}>{opt.label}</option>
                        ))}
                    </select>
                ) : (
                    <div className="inline-flex items-center gap-1 px-1 py-0.5 text-gray-700 select-none cursor-default">
                        <span>{value}</span>
                        <KeyboardArrowDown className="text-gray-500" fontSize="small" />
                    </div>
                )}
            </div>
        </div>
    )
}

type SettingsToggleProps = {
	checked: boolean
	onChange: (next: boolean) => void
	label: string
	description?: string
	className?: string
}

export const SettingsToggle = ({ checked, onChange, label, description, className }: SettingsToggleProps) => {
    return (
        <div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
            <div className="py-3">
                <div className="font-medium text-gray-600">{label}</div>
                {description && (
                    <p className="text-sm text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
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

type SettingsSliderProps = {
	label: string
	description?: string
	min: number
	max: number
	step?: number
	value: number
	onChange: (value: number) => void
	className?: string
	displayValue?: (value: number) => string
	showSaveButton?: boolean
	onSave?: () => void | Promise<void>
	saveDisabled?: boolean
	saveLabel?: string
}

export const SettingsSlider = ({ label, description, min, max, step = 1, value, onChange, className, displayValue, showSaveButton, onSave, saveDisabled, saveLabel }: SettingsSliderProps) => {
	return (
		<div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
			<div className="py-3">
				<div className="font-medium text-gray-600">{label}</div>
				{description && (
					<p className="text-sm text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
				)}
			</div>
			<div className="py-3">
				<div className="flex items-center gap-3">
					<input
						type="range"
						min={min}
						max={max}
						step={step}
						value={value}
						onChange={(e) => onChange(Number(e.target.value))}
						className="w-56 accent-blue-600"
					/>
					<span className="text-sm text-gray-700 w-10">{displayValue ? displayValue(value) : value}</span>
					{showSaveButton && (
						<button
							type="button"
							disabled={!!saveDisabled}
							onClick={onSave}
							className={`h-8 px-3 font-medium rounded-md transition-colors ${saveDisabled ? 'text-gray-500' : 'bg-blue-700 text-white hover:bg-blue-800'}`}
						>
							{saveLabel ?? 'Guardar'}
						</button>
					)}
				</div>
				<div className="flex justify-between text-xs text-gray-400 w-56">
					<span>{min}</span>
					<span>{max}</span>
				</div>
			</div>
		</div>
	)
}

type SettingsInputProps = {
	label: string
	description?: string
	value: string
	onChange: (value: string) => void
	placeholder?: string
	className?: string
	showSaveButton?: boolean
	onSave?: () => void | Promise<void>
	saveDisabled?: boolean
	saveLabel?: string
}

export const SettingsInput = ({ label, description, value, onChange, placeholder, className, showSaveButton, onSave, saveDisabled, saveLabel }: SettingsInputProps) => {
	return (
		<div className={`col-span-2 grid items-start gap-x-8 gap-y-1 ${className ?? ''}`} style={{ gridTemplateColumns: 'minmax(22rem, 32rem) 1fr' }}>
			<div className="py-3">
				<div className="font-medium text-gray-600">{label}</div>
				{description && (
					<p className="text-sm text-gray-500 max-w-[60ch] pr-6 mt-1">{description}</p>
				)}
			</div>
			<div className="py-3">
				<div className="flex items-center gap-3">
					<input
						type="text"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						placeholder={placeholder}
						className="w-72 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
					/>
					{showSaveButton && (
						<button
							type="button"
							disabled={!!saveDisabled}
							onClick={onSave}
							className={`h-8 px-3 font-medium rounded-md transition-colors ${saveDisabled ? 'text-gray-500' : 'bg-blue-700 text-white hover:bg-blue-800'}`}
						>
							{saveLabel ?? 'Guardar'}
						</button>
					)}
				</div>
			</div>
		</div>
	)
}
