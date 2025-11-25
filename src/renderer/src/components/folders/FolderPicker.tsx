import { useCallback, useMemo, useRef, useState } from 'react'
import { FolderOpen } from '@mui/icons-material'
import { useClickOutside } from '../../hooks/useClickOutside'

interface FolderPickerProps {
	availableFolders: string[]
	selectedFolders: string[]
	onAddFolder: (folder: string) => void
	/** Clases extra para el botón principal (se añaden a las por defecto) */
	buttonClassName?: string
	/** Clases de ancho para el dropdown (por defecto w-64) */
	dropdownWidthClassName?: string
	/** Posición del dropdown relativa al botón */
	placement?: 'top' | 'bottom'
	/** Si se debe cerrar el desplegable al seleccionar una carpeta (por defecto true) */
	closeOnSelect?: boolean
}

export const FolderPicker = ({
	availableFolders,
	selectedFolders,
	onAddFolder,
	buttonClassName = '',
	dropdownWidthClassName,
	placement = 'bottom',
	closeOnSelect = true,
}: FolderPickerProps) => {

	const [open, setOpen] = useState(false)
	const wrapperRef = useRef<HTMLDivElement | null>(null)

	useClickOutside(wrapperRef, open, () => setOpen(false))

	const availableToAdd = useMemo(
		() => availableFolders.filter(folder => !selectedFolders.includes(folder)),
		[availableFolders, selectedFolders]
	)

	const getFolderName = useCallback((folder: string) => {
		const parts = folder.split(/[\\/]/).filter(Boolean)
		return parts[parts.length - 1] || folder
	}, [])

	const getFolderShortPath = useCallback((folder: string) => {
		const parts = folder.split(/[\\/]/).filter(Boolean)
		if (parts.length <= 1) return ''
		// últimas 2 carpetes pare abans del nom de la carpeta
		const parents = parts.slice(Math.max(0, parts.length - 3), parts.length - 1)
		if (parents.length === 0) return ''
		const short = parents.join(' / ')
		return (parts.length > parents.length + 1 ? '.../' : '') + short
	}, [])

	const dropdownPositionClasses =
		placement === 'top'
			? 'bottom-full mb-2 right-0'
			: 'top-full mt-2 left-0'

	const handleSelect = async (folder: string) => {
		await onAddFolder(folder)
		if (closeOnSelect) setOpen(false)
	}

	return (
		<div className="relative" ref={wrapperRef}>
			<button
				type="button"
				onClick={() => setOpen(o => !o)}
				className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-md border border-dashed border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-colors ${buttonClassName}`}
			>
				<FolderOpen className="text-gray-500" fontSize="small" />
				<span className="text-gray-700">Afegir carpetes</span>
			</button>

			{open && (
				<div
					className={`absolute ${dropdownPositionClasses} ${dropdownWidthClassName ?? 'w-64'} rounded-xl border border-gray-200 bg-white shadow-lg overflow-hidden`}
				>
					{availableToAdd.length === 0 ? (
						<div className="px-3 py-2 text-xs text-gray-500">
							Totes les carpetes indexades ja estan associades.
						</div>
					) : (
						<ul className="max-h-56 overflow-auto text-sm">
							{availableToAdd.map((folder) => (
								<li key={folder}>
									<button
										type="button"
										onClick={() => handleSelect(folder)}
										className="w-full px-3 py-2 text-left hover:bg-gray-50"
										title={folder}
									>
										<span className="block truncate font-medium">
											{getFolderName(folder)}
										</span>
										{getFolderShortPath(folder) && (
											<span className="block truncate text-[11px] text-gray-500">
												{getFolderShortPath(folder)}
											</span>
										)}
									</button>
								</li>
							))}
						</ul>
					)}
				</div>
			)}
		</div>
	)
}


