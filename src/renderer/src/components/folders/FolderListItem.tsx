import { ExpandMore, Folder, Search, DeleteOutline } from '@mui/icons-material'
import { compactDir, formatBytes, getLastFolder } from '@renderer/func'

export type FolderListItemProps = {
	dir: string
	filesCount?: number
	totalSizeBytes?: number
	expanded?: boolean
	onToggle?: () => void
	onOpen?: () => void
	onDelete?: () => void
}

export const FolderListItem = ({
	dir,
	filesCount,
	totalSizeBytes,
	expanded = false,
	onToggle,
	onOpen,
	onDelete,
}: FolderListItemProps) => {

	const name = getLastFolder(dir)
	const subtitle = compactDir(dir)
	const totalSizeLabel = typeof totalSizeBytes === 'number' ? formatBytes(totalSizeBytes) : undefined
	
    return (
		<button
			onClick={onToggle}
			className="group w-full rounded-md ring-1 ring-gray-100 bg-white hover:ring-gray-200 transition-colors p-2"
		>
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-2 min-w-0">
					<ExpandMore className={`!text-base text-gray-500 transition-transform ${expanded && 'rotate-180'}`} />
					<div className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-600 text-white shrink-0">
						<Folder className="!text-base" />
					</div>
					<div className="min-w-0 text-left">
						<span className="block font-medium text-gray-900 truncate">{name}</span>
						{subtitle && (
							<span className="block text-sm text-gray-500 truncate" title={dir}>{subtitle}</span>
						)}
					</div>
				</div>
				<div className="flex items-center gap-0 flex-shrink-0">
					{(typeof filesCount === 'number' || totalSizeLabel) && (
						<div className="text-sm mr-2 text-gray-500 flex items-center gap-2">
							{typeof filesCount === 'number' && <span>{filesCount} fitxers</span>}
							{typeof filesCount === 'number' && totalSizeLabel && <span>·</span>}
							{totalSizeLabel && <span>{totalSizeLabel}</span>}
						</div>
					)}
					<div className="w-6 h-6 flex items-center justify-center">
						<button
							onClick={(e) => { e.stopPropagation(); onOpen?.() }}
							className={`p-1 text-gray-400 hover:text-gray-600 transition-opacity
								${expanded ? 'opacity-100 pointer-events-auto' : 'opacity-0 group-hover:opacity-100'}`}
							title="Veure carpeta"
						>
							<Search fontSize="small" />
						</button>
					</div>
					<div className="w-6 h-6 flex items-center justify-center">
						<button
							onClick={(e) => { e.stopPropagation(); onDelete?.() }}
							className={`p-1 text-gray-400 hover:text-gray-600 transition-opacity
								${expanded ? 'opacity-100 pointer-events-auto' : 'opacity-0 group-hover:opacity-100'}`}
							title="Eliminar carpeta"
						>
							<DeleteOutline fontSize="small" />
						</button>
					</div>
				</div>
			</div>
		</button>
	)
}
