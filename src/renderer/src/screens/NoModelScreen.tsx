import { useAtom } from 'jotai'
import { checkModelsAtom } from '../stores/models'

export const NoModelScreen = () => {
    
    const [, checkModels] = useAtom(checkModelsAtom)

    const handleLoadModel = async () => {
        // TODO: Implement initial loading model logic
        console.log('simulating model loading')
        await checkModels() // check after installing
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-6">
            <div className="max-w-md w-full">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <div className="mb-6">
                        <h1 className="text-xl font-semibold text-gray-900 mb-3">
                            No hi ha models instal·lats
                        </h1>
                        <p className="text-gray-600 leading-relaxed">
                            Necessites instal·lar un model per començar a utilitzar l'aplicació
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-medium text-gray-900">Model Recomanat</h3>
                                <span className="text-xs text-gray-500 bg-white px-3 py-1 rounded-full border">
                                    ~1.4GB
                                </span>
                            </div>
                            <p className="text-sm text-gray-700 font-mono bg-white px-3 py-2 rounded border text-left">
                                salamandra-2b-instruct.i1-Q4_K_M.gguf
                            </p>
                        </div>

                        <button
                            onClick={handleLoadModel}
                            className="w-full px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors duration-200"
                        >
                            Carregar Model
                        </button>

                        <p className="text-xs text-gray-400">
                            En un futur, es podran seleccionar i instal·lar diferents models
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
