import React from 'react'
import { CreateNewFolder } from '@mui/icons-material'

interface NewProjectButtonProps {
	onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
}

export const NewProjectButton = ({ onClick }: NewProjectButtonProps) => {
	return (
		<button
			onClick={onClick}
			className="p-2 transition-colors hover:bg-gray-200 rounded-xl w-full text-sm flex items-center gap-2"
			type="button"
		>
			<CreateNewFolder className="text-gray-500" fontSize="small" />
			<span>Nou projecte</span>
		</button>
	)
}
 

