import { atom } from 'jotai'
import { Model } from '@shared/types'

export const hasModelsAtom = atom<boolean | null>(null)
export const availableModelsAtom = atom<Model[]>([])
export const selectedModelAtom = atom<Model | null>(null)

export const checkModelsAtom = atom(
  null,
  async (_get, set) => {
    try {
      const result = await window.models.checkModels()
      set(hasModelsAtom, result)
    } catch (error) {
      console.error('Error checking models:', error)
      set(hasModelsAtom, false)
    }
  }
)

export const loadAvailableModelsAtom = atom(
  null,
  async (_get, set) => {
    try {
      const models = await window.models.getModels()
      set(availableModelsAtom, models)
    } catch (error) {
      console.error('Error loading available models:', error)
      set(availableModelsAtom, [])
    }
  }
) 