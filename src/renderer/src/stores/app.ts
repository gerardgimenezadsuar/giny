import { atom } from 'jotai';
import { MAIN_VIEWS } from '@shared/constants';
import { hasModelsAtom } from "./models"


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

// views
export type MainView = typeof MAIN_VIEWS[keyof typeof MAIN_VIEWS]
export const mainViewAtom = atom<MainView>(MAIN_VIEWS.main)

// panel
export const docPanelOpenAtom = atom<boolean>(false)

export type DocPanelTabId = 0 | 1 | 2
export const docPanelActiveTabAtom = atom<DocPanelTabId>(0)
export const docPanelWidthAtom = atom<number>(420)

// settings
export type SettingsTabId = 0 | 1 | 2 | 3
export const SETTINGS_TABS = {
	general: 0,
	models: 1,
	ollama: 2,
	capacity: 3,
} as const
export const settingsActiveTabAtom = atom<SettingsTabId>(0)