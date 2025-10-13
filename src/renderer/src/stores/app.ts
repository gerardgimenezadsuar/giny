import { atom } from 'jotai';
import { hasModelsAtom } from "./models"


export const isLoadingAtom = atom(false)
export const ragEnabledAtom = atom<boolean>(true)

export const currentScreenAtom = atom((get) => {

    const hasModels = get(hasModelsAtom)
    const isLoading = get(isLoadingAtom)
    
    if (isLoading) return 'loading'
    if (hasModels === false) return 'no_models'
    if (hasModels === true) return 'main'
    return 'loading'
})