import { useEffect, useRef } from "react"

interface FloatingModalProps {
    isOpen: boolean
    onClose: () => void
    children: React.ReactNode
    anchorElement?: HTMLElement | null
    variant?: 'default' | 'compact'
}

export const FloatingModal = ({ 
    isOpen, 
    onClose,
    children,
    anchorElement,
    variant = "default"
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
        return { 
            top: `${rect.bottom + 8}px`, 
            left: `${rect.left}px` 
        }
    }

    const position = getPosition()

    return (
        <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 bg-black bg-opacity-10" />
            <div 
                ref={modalRef}
                className={`absolute bg-white rounded-sm shadow-lg border border-gray-200 ${
                    variant === 'compact' 
                        ? 'min-w-[120px] max-w-[150px]' 
                        : 'min-w-[180px] max-w-[280px]'
                }`}
                style={position}
            >
                <div className={`${variant === 'compact' ? 'px-1 py-1' : 'px-2 py-2'} text-sm text-gray-600`}>
                    {children}
                </div>
            </div>
        </div>
    )
} 