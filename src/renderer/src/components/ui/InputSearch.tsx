import { Search } from "@mui/icons-material"

interface InputSearchProps {
    value: string
    onChange: (value: string) => void
}

export const InputSearch = ({ value, onChange }: InputSearchProps) => {
    return (
        <div className="px-4 pb-4">
			<div className="group relative">
				<div className="flex items-center gap-2 rounded-md bg-gray-50 ring-1 ring-gray-200 group-hover:ring-gray-400 transition-colors">
					<Search className="ml-2 text-gray-500 !text-base" />
					<input
						type="text"
						placeholder="Cercar…"
						aria-label="Cercar"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						className="w-full bg-transparent border-0 outline-none text-sm text-gray-900 placeholder:text-gray-400 py-1.5 pr-2"
					/>
				</div>
            </div>
        </div>
    )
}