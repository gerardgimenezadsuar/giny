import { useEffect, useRef } from "react"

interface FloatingModalProps {
    isOpen: boolean
    onClose: () => void
    children: React.ReactNode
    anchorElement?: HTMLElement | null
    variant?: 'default' | 'compact'
    placement?: 'bottom' | 'right'
}

export const FloatingModal = ({ 
    isOpen, 
    onClose,
    children,
    anchorElement,
    variant = "default",
    placement = 'bottom'
}: FloatingModalProps) => {

    const modalRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose()
            }
        }
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside)
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    const getPosition = () => {
        if (!anchorElement) {
            return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
        }

        const rect = anchorElement.getBoundingClientRect()
        const windowWidth = window.innerWidth
        const modalWidth = variant === 'compact' ? 150 : 400

        if (placement === 'right') {
            // right anchor placement
            let left = rect.right + 8
            if (left + modalWidth > windowWidth) {
                left = rect.left - modalWidth - 8
            }
            return {
                top: `${rect.top}px`,
                left: `${left}px`
            }
        } else {
            // bottom placement (default)
            let left = rect.left
            if (left + modalWidth > windowWidth) {
                left = rect.right - modalWidth
            }
            return {
                top: `${rect.bottom + 8}px`,
                left: `${left}px`
            }
        }
    }

    const position = getPosition()

    return (
        <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 bg-black bg-opacity-10" />
            <div
                ref={modalRef}
                className={`absolute bg-white rounded-lg shadow-xl border border-gray-200 ${
                    variant === 'compact'
                        ? 'min-w-[120px] max-w-[150px]'
                        : 'min-w-[320px]'
                }`}
                style={position}
            >
                {children}
            </div>
        </div>
    )
}
