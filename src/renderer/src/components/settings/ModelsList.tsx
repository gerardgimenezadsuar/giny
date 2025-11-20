import { useMemo, useState } from "react"
import { useAtomValue, useSetAtom } from "jotai"
import { availableModelsAtom, loadedModelsAtom, selectedModelAtom, selectModelAtom, activateModelAtom, unloadModelAtom } from "@renderer/stores/models"
import { DeleteOutline } from "@mui/icons-material"
import { InfoToast } from "@renderer/components/ui"
import { CheckCircleOutline } from "@mui/icons-material"


export const ModelsList = () => {

    const availableModels = useAtomValue(availableModelsAtom)
    const selectedModel = useAtomValue(selectedModelAtom)
    const loadedModels = useAtomValue(loadedModelsAtom)
	const selectModel = useSetAtom(selectModelAtom)
	const activateModel = useSetAtom(activateModelAtom)
	const unloadModel = useSetAtom(unloadModelAtom)
    const [toastMessage, setToastMessage] = useState<string | null>(null)

	const loadedModelIds = useMemo(() => new Set(loadedModels), [loadedModels])
	const selectedModelId = selectedModel?.id

    return (
        <>
        <div className="py-3 col-span-2">
            <span className="font-medium text-gray-600">Llistat de models disponibles</span>
            
            <div className="mt-3">
                <ul className="divide-y divide-gray-100">
                    {availableModels.map((model) => {
                        const isLoaded = loadedModelIds.has(model.id)
                        const isSelected = selectedModelId === model.id
                        return (
                            <li key={model.id} className="px-4 py-2.5 hover:bg-gray-50 active:bg-gray-100 transition-colors">
                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {isLoaded ? (
                                            <div className="bg-blue-600 w-2 h-2 rounded-full"/>
                                        ) : (
                                            <div className="bg-gray-200 w-2 h-2 rounded-full"/>
                                        )}
                                        <span className={`text-gray-600 truncate text-left ${isSelected && 'font-medium'}`}>
                                            {model.name}
                                        </span>
                                        <span className="text-xs text-gray-500 flex-shrink-0">
                                            {typeof model.size === 'number' && model.size > 0 ? `${model.size.toFixed(1)} GB` : '—'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={isLoaded ? () => selectModel(model) : () => activateModel(model.id)}
                                            className="px-3 py-1 text-sm font-medium text-gray-600 border border-gray-300 rounded-full hover:border-gray-400 hover:text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-200"
                                        >
                                            {isLoaded ?
                                                isSelected ?
                                                    'Seleccionat' :
                                                    'Seleccionar' 
                                                : 'Carregar'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={isLoaded ? async () => {
                                                const ok = await unloadModel(model.id)
                                                if (ok) {
                                                    setToastMessage(`El model ${model.name} s'ha alliberat de la memòria`)
                                                    setTimeout(() => setToastMessage(null), 2500)
                                                }
                                            } : undefined}
                                            disabled={!isLoaded}
                                            className={`p-1 rounded-lg transition-colors focus:ring-2 focus:ring-gray-200 ${isLoaded ? 'text-gray-500 hover:text-gray-700' : 'text-gray-300'}`}
                                            title="Alliberar"
                                        >
                                            <DeleteOutline fontSize="small" />
                                        </button>
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </div>
        {toastMessage && (
            <InfoToast
                message={toastMessage}
                icon={<CheckCircleOutline fontSize="small" className="text-green-600" />}
            />
        )}
        </>
    )
}
