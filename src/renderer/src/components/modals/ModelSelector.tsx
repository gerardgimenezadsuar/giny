import { useAtom } from 'jotai'
import { availableModelsAtom, fetchAvailableModelsAtom, selectModelAtom, activateModelAtom, isLoadingModelAtom, loadedModelsAtom } from '../../stores/models'
import { useEffect, useRef, useState } from 'react'
import { Model } from '@shared/types'
import { useClickOutside } from '../../hooks/useClickOutside'
// import { useAnchoredPosition } from '../../hooks/useAnchoredPosition'
import { mainViewAtom, settingsActiveTabAtom, SETTINGS_TABS } from '@renderer/stores/app'
import { MAIN_VIEWS } from '@shared/constants'
import { useAnchoredPosition } from '@renderer/hooks/useAnchoredPosition'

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
    const [, fetchModels] = useAtom(fetchAvailableModelsAtom)
    const [, selectModel] = useAtom(selectModelAtom)
    const [, activateModel] = useAtom(activateModelAtom)
    const [, setIsLoadingModel] = useAtom(isLoadingModelAtom)
    const [loadedModels] = useAtom(loadedModelsAtom)
    const [, setMainView] = useAtom(mainViewAtom)
    const [, setSettingsTab] = useAtom(settingsActiveTabAtom)

    const [isLoading, setIsLoading] = useState(false)
    const modalRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (isOpen) {
            setIsLoading(true)
            fetchModels().finally(() => setIsLoading(false))
        }
    }, [isOpen, fetchModels])

    useClickOutside(modalRef, isOpen, onClose)

    const position = useAnchoredPosition(anchorElement, { placement: 'bottom'})

    const handleModelSelect = async (model: Model) => {
        try {
            setIsLoadingModel(true)
            await selectModel(model)
            onClose()
            await activateModel(model.id)
        } catch (error) {
            console.error('Error selecting model:', error)
        } finally {
            setIsLoadingModel(false)
        }
    }

    const openModelsSettings = () => {
        setMainView(MAIN_VIEWS.settings)
        setSettingsTab(SETTINGS_TABS.models)
        onClose()
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50">
            <div
                ref={modalRef}
				className="panel-base min-w-[190px] max-w-[260px]"
                style={position}
            >
				<div className="panel-list">
                    {isLoading ? (
                        <div className="px-3 py-2 text-center text-gray-500">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900 mx-auto mb-2"></div>
                            Carregant models...
                        </div>
                    ) : availableModels.length === 0 ? (
                        <div className="px-3 py-2 text-center text-gray-500">
                            No s'ha trobat cap model disponible
                        </div>
                    ) : (
                        availableModels.map((model) => {
                            const isLoaded = loadedModels.includes(model.id)
                            const isSelected = selectedModel?.id === model.id
                            return (
                                <div
                                    key={model.id}
                                    className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                                    onClick={() => handleModelSelect(model)}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        {isLoaded ? (
                                            <div className="bg-blue-600 w-2 h-2 rounded-full"/>
                                        ) : (
                                            <div className="bg-gray-200 w-2 h-2 rounded-full"/>
                                        )}
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-sm text-gray-700 truncate ${isSelected && 'font-medium'}`}>
                                                {model.name}
                                            </span>
                                            {model.size && (
                                                <span className="text-xs text-gray-500">
                                                    {typeof model.size === 'number' && model.size > 0 ? `${model.size.toFixed(1)} GB` : '—'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
                <div className="border-t border-gray-100">
                    <button
                        type="button"
                        onClick={openModelsSettings}
                        className="w-full text-center py-2 text-sm font-medium text-blue-700 hover:bg-gray-50 rounded-b-md"
                    >
                        Configurar models
                    </button>
                </div>
            </div>
        </div>
    )
} 