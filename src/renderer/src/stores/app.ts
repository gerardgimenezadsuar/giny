import { atom } from 'jotai';
import { hasModelsAtom } from "./models"
import { MAIN_VIEWS } from '@shared/constants';


export const isLoadingAtom = atom(false)
export const ragEnabledAtom = atom<boolean>(false)

export const currentScreenAtom = atom((get) => {

    const hasModels = get(hasModelsAtom)
    const isLoading = get(isLoadingAtom)
    
    if (isLoading) return 'loading'
    if (hasModels === false) return 'no_models'
    if (hasModels === true) return 'main'
    return 'loading'
})

export type MainView = typeof MAIN_VIEWS[keyof typeof MAIN_VIEWS]
export const mainViewAtom = atom<MainView>(MAIN_VIEWS.main)