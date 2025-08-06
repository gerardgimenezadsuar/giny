import { FloatingModal } from "../ui/FloatingModal"
import { useAtom } from 'jotai'
import { availableModelsAtom, loadAvailableModelsAtom, selectModelAtom } from '../../stores/models'
import { useEffect, useState } from 'react'
import { Model } from '@shared/types'

interface ModelSelectorProps {
    isOpen: boolean
    onClose: () => void
    selectedModel?: Model
    anchorElement?: HTMLElement | null
}

export const ModelSelector = ({ 
    isOpen, 
    onClose, 
    selectedModel,
    anchorElement
}: ModelSelectorProps) => {

    const [availableModels] = useAtom(availableModelsAtom)
    const [, loadModels] = useAtom(loadAvailableModelsAtom)
    const [, selectModel] = useAtom(selectModelAtom)

    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        if (isOpen) {
            setIsLoading(true)
            loadModels().finally(() => setIsLoading(false))
        }
    }, [isOpen, loadModels])

    const handleModelSelect = async (model: Model) => {
        try {
            await selectModel(model)
            onClose()
        } catch (error) {
            console.error('Error selecting model:', error)
        }
    }

    return (
        <FloatingModal
            isOpen={isOpen}
            onClose={onClose}
            title="Seleccionar model"
            anchorElement={anchorElement}
        >
            <div className="space-y-1">
                {isLoading ? (
                    <div className="p-4 text-center text-gray-500">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2"></div>
                        Carregant models...
                    </div>
                ) : availableModels.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                        No s'ha trobat cap model disponible
                    </div>
                ) : (
                    availableModels.map((model) => (
                        <div
                            key={model.id}
                            className="flex items-center justify-between p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors"
                            onClick={() => handleModelSelect(model)}
                        >
                            <div className="flex items-center space-x-2">
                                <div className="flex flex-col">
                                    <span className={`text-xs text-gray-700 ${selectedModel?.id === model.id && 'font-medium'}`}>
                                        {model.name}
                                    </span>
                                    {model.size && (
                                        <span className="text-xs text-gray-500">
                                            {model.size} GB
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </FloatingModal>
    )
} 