import { atom } from 'jotai'
import { isLoadingAtom } from './app'


export const hasModelsAtom = atom<boolean | null>(null)

export const checkModelsAtom = atom(
  null,
  async (_get, set) => {
    set(isLoadingAtom, true)
    try {
      const result = await window.models.checkModels()
      set(hasModelsAtom, result)
    } catch (error) {
      console.error('Error checking models:', error)
      set(hasModelsAtom, false)
    } finally {
      set(isLoadingAtom, false)
    }
  }
) 