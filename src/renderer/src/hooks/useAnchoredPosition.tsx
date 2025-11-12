import { useMemo } from 'react'
import type { CSSProperties } from 'react'

type Placement = 'right' | 'bottom'

interface Options {
	placement?: Placement
	offset?: number
}

export function useAnchoredPosition(
	anchorElement: HTMLElement | null | undefined,
	options: Options = {}
): CSSProperties | undefined {
	
	const { placement = 'bottom', offset = 8 } = options

	return useMemo(() => {
		if (!anchorElement) return undefined
		const rect = anchorElement.getBoundingClientRect()
		if (placement === 'right') {
			return {
				top: `${rect.top}px`,
				left: `${rect.right + offset}px`,
			}
		}
		// default: bottom
		return {
			top: `${rect.bottom + offset}px`,
			left: `${rect.left}px`,
		}
	}, [anchorElement, placement, offset])
}


