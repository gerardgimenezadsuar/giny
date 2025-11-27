import { useCallback, useState } from 'react'
import { useAtom } from 'jotai'
import { checkModelsAtom } from '@/stores/models'
import { ModelDownloader } from '@/components/settings/ModelDownloader'


export const NoModelScreen = () => {

    const [, checkModels] = useAtom(checkModelsAtom)
    const [isChecking, setIsChecking] = useState(false)

    const recheckModels = useCallback(async () => {
        setIsChecking(true)
        try {
            await checkModels()
        } catch (err) {
            console.error('Error checking models:', err)
        } finally {
            setIsChecking(false)
        }
    }, [checkModels])

    const handleOpenModelsFolder = useCallback(async () => {
        try {
            await window.files.openModelsFolder()
        } catch (err) {
            console.error('Error obrint la carpeta de models:', err)
        }
    }, [])

    return (
        <div className="flex h-full w-full overflow-y-auto bg-gray-50">
            <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-12">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
                    <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex-1">
                            <span className="text-xs font-semibold uppercase tracking-wide text-blue-600 mb-2">Sense models instal·lats</span>
                            <h4 className="text-3xl font-semibold text-gray-900">Instal·la un model per començar a conversar</h4>
                            <p className="mt-3 text-base text-gray-600 leading-relaxed">
                                L&apos;aplicació necessita almenys un model GGUF per generar respostes. Utilitza els models recomanats o enganxa un enllaç de Hugging Face.
                            </p>
                        </div>
                        <div className="w-full max-w-sm">
                            <button
                                type="button"
                                onClick={recheckModels}
                                disabled={isChecking}
                                className={`w-full rounded-xl px-4 py-3 font-semibold text-white shadow-sm transition-colors ${
                                    isChecking ? 'bg-blue-200 cursor-wait' : 'bg-blue-700 hover:bg-blue-800'
                                }`}
                            >
                                {isChecking ? 'Comprovant models...' : 'Ja l\'he instal·lat, comprova-ho'}
                            </button>
                            <p className="mt-2 text-gray-500 text-center">
                                També els pots{' '}
                                <button
                                    type="button"
                                    onClick={handleOpenModelsFolder}
                                    className="font-semibold text-blue-600 hover:text-blue-800 underline underline-offset-2"
                                >
                                    afegir manualment
                                </button>{' '}
                                a la carpeta configurada i tornar a comprovar.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 space-y-3 text-sm text-gray-700">
                        <div className="flex items-start gap-3">
                            <span className="mt-1 h-2 w-2 rounded-full bg-blue-600" />
                            <p>Fes servir els models recomanats de Salamandra per obtenir la millor compatibilitat immediata.</p>
                        </div>
                        <div className="flex items-start gap-3">
                            <span className="mt-1 h-2 w-2 rounded-full bg-blue-600" />
                            <p>Si ja tens un fitxer .gguf o un enllaç de Hugging Face, utilitza el mode avançat per descarregar-lo al teu equip.</p>
                        </div>
                        <div className="flex items-start gap-3">
                            <span className="mt-1 h-2 w-2 rounded-full bg-blue-600" />
                            <p>Quan el model estigui disponible, el xat s&apos;activarà automàticament sense fer res més.</p>
                        </div>
                    </div>
                </div>

                <ModelDownloader onDownloadSuccess={recheckModels} />
            </div>
        </div>
    )
}
