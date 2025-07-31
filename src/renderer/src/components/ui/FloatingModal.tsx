import { useEffect, useRef } from "react"
import { CloseBtn } from "../buttons/CloseBtn"

interface FloatingModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    children: React.ReactNode
    anchorElement?: HTMLElement | null
}

export const FloatingModal = ({ 
    isOpen, 
    onClose,
    title = "", 
    children,
    anchorElement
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
            <div className="absolute inset-0 bg-black bg-opacity-20" />
            <div 
                ref={modalRef}
                className="absolute bg-white rounded-lg shadow-lg min-w-[180px] max-w-[280px]"
                style={position}
            >
                {title && (
                    <div className="flex items-center justify-between p-3">
                        <span className="text-sm font-medium text-gray-600">{title}</span>
                        <CloseBtn onClick={onClose}/>
                    </div>
                )}
                <div className="px-3 pb-3 text-sm text-gray-600">
                    {children}
                </div>
            </div>
        </div>
    )
} 