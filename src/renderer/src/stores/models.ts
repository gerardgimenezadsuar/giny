import { atom } from 'jotai'
import { Model, ModelConfig, InferenceResponse, GenerationOptions } from '@shared/types'
import { MODEL_DEFAULTS } from '@shared/constants'


export const hasModelsAtom = atom<boolean | null>(null)
export const availableModelsAtom = atom<Model[]>([])
export const selectedModelAtom = atom<Model | null>(null)

export const loadedModelsAtom = atom<string[]>([])
export const modelUsageAtom = atom<Map<string, number>>(new Map())
export const isGeneratingAtom = atom<boolean>(false)
export const isLoadingModelAtom = atom<boolean>(false)
export const currentModelConfigAtom = atom<ModelConfig>(MODEL_DEFAULTS)
export const streamingResponseAtom = atom<{ requestId: string; text: string } | null>(null)

const isContextLimitError = (error: any): boolean => {
  const message = (error?.message || '').toString().toLowerCase()
  return error?.code === 'context_limit' ||
    message.includes('context_limit') ||
    message.includes('kv slot') ||
    message.includes('context window')
}

const calculateModelStatus = (modelId: string, loadedModels: string[], modelUsage: Map<string, number>) => {
  const isLoaded = loadedModels.includes(modelId)
  const lastUsed = modelUsage.get(modelId)
  return {
    modelId,
    isLoaded,
    lastUsed: lastUsed ? new Date(lastUsed).toISOString() : undefined,
    memoryUsage: isLoaded ? 1024 : undefined // TODO: get actual memory usage
  }
}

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

export const fetchAvailableModelsAtom = atom(
  null,
  async (_get, set) => {
    try {
      const models = await window.models.getModels()
      set(availableModelsAtom, models)
    } catch (error) {
      console.error('Error fetching available models:', error)
      set(availableModelsAtom, [])
    }
  }
)

export const selectModelAtom = atom(
  null,
  async (_get, set, model: Model) => {
    try {
      set(selectedModelAtom, model)
      try { await window.settings.update({ selectedModelId: model.id }) } catch (e) { console.error('Error persisting selectedModelId:', e) }
    } catch (error) {
      console.error('Error selecting model:', error)
    }
  }
)

export const activateModelAtom = atom(
  null,
  async (_get, set, modelId: string) => {
    try {
      const success = await window.models.loadModel(modelId)
      if (success) {
        // update loaded models list
        const loadedModels = await window.models.getLoadedModels()
        set(loadedModelsAtom, loadedModels)
        
        // update usage tracking
        const currentUsage = _get(modelUsageAtom)
        const newUsage = new Map(currentUsage)
        newUsage.set(modelId, Date.now())
        set(modelUsageAtom, newUsage)
      }
      return success
    } catch (error) {
      console.error('Error activating model:', error)
      return false
    }
  }
)

export const unloadModelAtom = atom(
  null,
  async (_get, set, modelId: string) => {
    try {
      const success = await window.models.unloadModel(modelId)
      if (success) {
        // update loaded models list
        const loadedModels = await window.models.getLoadedModels()
        set(loadedModelsAtom, loadedModels)
        
        // update usage tracking
        const currentUsage = _get(modelUsageAtom)
        const newUsage = new Map(currentUsage)
        newUsage.delete(modelId)
        set(modelUsageAtom, newUsage)
      }
      return success
    } catch (error) {
      console.error('Error unloading model:', error)
      return false
    }
  }
)

type GenerateResponseOptions = {
  disableStreaming?: boolean
  responseFormat?: GenerationOptions['responseFormat']
}

export const generateResponseAtom = atom(
  null,
  async (_get, set, modelId: string, prompt: string, config?: ModelConfig, options?: GenerateResponseOptions) => {
    let cleanupListeners: Array<() => void> = []
    const cleanup = () => {
      cleanupListeners.forEach(fn => fn && fn())
      cleanupListeners = []
    }
    const requestId = `stream_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const disableStreaming = options?.disableStreaming ?? false
    try {
      set(isGeneratingAtom, true)
      
      // check if model is loaded
      const loadedModels = _get(loadedModelsAtom)
      if (!loadedModels.includes(modelId)) {
        const loadSuccess = await set(activateModelAtom, modelId)
        if (!loadSuccess) {
          throw new Error(`Failed to activate model: ${modelId}`)
        }
      }
      
      // Determine effective config:
      let effectiveConfig: ModelConfig | null = null
      if (config) {
        effectiveConfig = config
      } else {
        try {
          const s = await window.settings.get()
          if (s?.modelConfigMode === 'perModel' && s.modelConfigs && s.modelConfigs[modelId]) {
            effectiveConfig = s.modelConfigs[modelId]
          } else if (s?.globalModelConfig) {
            effectiveConfig = s.globalModelConfig
          }
        } catch (e) {
          console.error('Error loading model config from settings:', e)
        }
        if (!effectiveConfig) {
          effectiveConfig = _get(currentModelConfigAtom) || MODEL_DEFAULTS
        }
      }

      let response: InferenceResponse
      if (disableStreaming) {
        response = await window.models.generateResponse(modelId, prompt, effectiveConfig, {
          responseFormat: options?.responseFormat
        })
      } else {
        set(streamingResponseAtom, { requestId, text: '' })
        const onChunk = window.models.onResponseStreamChunk((payload) => {
          if (!payload || payload.requestId !== requestId) return
          set(streamingResponseAtom, (prev) => {
            if (prev && prev.requestId === requestId) {
              return { requestId, text: prev.text + (payload.token || '') }
            }
            return { requestId, text: payload.token || '' }
          })
        })
        const onError = window.models.onResponseStreamError((payload) => {
          if (!payload || payload.requestId !== requestId) return
          console.error('Streaming error from main process:', payload.message)
          set(streamingResponseAtom, null)
        })
        const onEnd = window.models.onResponseStreamEnd((payload) => {
          if (!payload || payload.requestId !== requestId) return
          // keep the final text in state until caller persists the message
        })
        cleanupListeners = [onChunk, onError, onEnd]

        try {
          response = await window.models.generateResponseStream(requestId, modelId, prompt, effectiveConfig, {
            responseFormat: options?.responseFormat
          })
        } catch (streamError) {
          const contextLimit = isContextLimitError(streamError)
          const logMessage = contextLimit
            ? 'Streaming generation failed: context window is full'
            : 'Streaming generation failed, falling back to non-streaming:'
          console.error(logMessage, streamError)
          set(streamingResponseAtom, null)
          cleanup()
          if (contextLimit) {
            throw streamError
          }
          response = await window.models.generateResponse(modelId, prompt, effectiveConfig, {
            responseFormat: options?.responseFormat
          })
        }
      }
      
      const currentUsage = _get(modelUsageAtom)
      const newUsage = new Map(currentUsage)
      newUsage.set(modelId, Date.now())
      set(modelUsageAtom, newUsage)
      
      return response
    } catch (error) {
      console.error('Error generating response:', error)
      set(streamingResponseAtom, null)
      throw error
    } finally {
      cleanup()
      set(isGeneratingAtom, false)
    }
  }
)

export const getModelStatusAtom = atom(
  (get) => (modelId: string) => {
    const loadedModels = get(loadedModelsAtom)
    const modelUsage = get(modelUsageAtom)
    return calculateModelStatus(modelId, loadedModels, modelUsage)
  }
)

export const refreshModelStatusAtom = atom(
  null,
  async (_get, set) => {
    try {
      const loadedModels = await window.models.getLoadedModels()
      set(loadedModelsAtom, loadedModels)
      
      // update usage for loaded models that don't have usage tracking
      const currentUsage = _get(modelUsageAtom)
      const newUsage = new Map(currentUsage)
      
      for (const modelId of loadedModels) {
        if (!newUsage.has(modelId)) {
          newUsage.set(modelId, Date.now())
        }
      }
      set(modelUsageAtom, newUsage)
    } catch (error) {
      console.error('Error refreshing model status:', error)
    }
  }
) 
