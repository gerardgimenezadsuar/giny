import React from 'react'

interface ToastProps {
	message: string
	icon?: React.ReactNode
	className?: string
}

export const InfoToast = ({ message, icon, className = '' }: ToastProps) => {
	return (
		<div className="fixed bottom-6 right-6 z-50">
            <div className={`flex items-center gap-2 bg-white/95 backdrop-blur border-2 border-gray-200 text-gray-800 rounded-lg px-4 py-2 text-sm ${className}`}>
				{icon}
				<span>{message}</span>
			</div>
		</div>
	)
}

// TODO: Afegir funció toast al indexar documents


