import { useEffect } from 'react'


export function useClickOutside(
	ref: React.RefObject<HTMLElement | null>,
	enabled: boolean,
	onClickOutside: () => void
) {
	
	useEffect(() => {
		if (!enabled) return
		const handleClickOutside = (event: MouseEvent) => {
			if (ref.current && !ref.current.contains(event.target as Node)) {
				onClickOutside()
			}
		}
		document.addEventListener('mousedown', handleClickOutside)
		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
		}
	}, [enabled, onClickOutside, ref])
}


