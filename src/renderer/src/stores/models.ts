import { atom } from 'jotai'
import { Model, ModelConfig, InferenceResponse, OllamaConnectionStatus, GenerationOptions } from '@shared/types'
import { MODEL_DEFAULTS } from '@shared/constants'

// Helper to check if a model is an Ollama model
export const isOllamaModel = (modelId: string): boolean => modelId.startsWith('ollama:')

export const hasModelsAtom = atom<boolean | null>(null)
export const availableModelsAtom = atom<Model[]>([])
export const selectedModelAtom = atom<Model | null>(null)

// Ollama-specific atoms
export const ollamaConnectionAtom = atom<OllamaConnectionStatus | null>(null)
export const ollamaModelsAtom = atom<Model[]>([])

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
      // Fetch local models
      const localModels = await window.models.getModels()
      
      // Always try to fetch Ollama models (Ollama is the default backend now)
      let ollamaModels: Model[] = []
      try {
        const connectionStatus = await window.ollama.checkConnection()
        set(ollamaConnectionAtom, connectionStatus)

        if (connectionStatus.connected) {
          ollamaModels = await window.ollama.getModels()
          set(ollamaModelsAtom, ollamaModels)
        } else {
          set(ollamaModelsAtom, [])
        }
      } catch (ollamaError) {
        console.error('Error fetching Ollama models:', ollamaError)
        set(ollamaConnectionAtom, { connected: false, error: 'Failed to connect' })
        set(ollamaModelsAtom, [])
      }
      
      // Combine local and Ollama models
      const allModels = [...localModels, ...ollamaModels]
      set(availableModelsAtom, allModels)
    } catch (error) {
      console.error('Error fetching available models:', error)
      set(availableModelsAtom, [])
    }
  }
)

// Refresh Ollama connection status
export const checkOllamaConnectionAtom = atom(
  null,
  async (_get, set) => {
    try {
      const connectionStatus = await window.ollama.checkConnection()
      set(ollamaConnectionAtom, connectionStatus)
      return connectionStatus
    } catch (error) {
      console.error('Error checking Ollama connection:', error)
      const status = { connected: false, error: 'Failed to connect' }
      set(ollamaConnectionAtom, status)
      return status
    }
  }
)

// Fetch only Ollama models
export const fetchOllamaModelsAtom = atom(
  null,
  async (_get, set) => {
    try {
      const models = await window.ollama.getModels()
      set(ollamaModelsAtom, models)
      return models
    } catch (error) {
      console.error('Error fetching Ollama models:', error)
      set(ollamaModelsAtom, [])
      return []
    }
  }
)

export const selectModelAtom = atom(
  null,
  async (_get, set, model: Model | null) => {
    try {
      set(selectedModelAtom, model)
      try { 
        await window.settings.update({ selectedModelId: model?.id || undefined }) 
      } catch (e) { 
        console.error('Error persisting selectedModelId:', e) 
      }
    } catch (error) {
      console.error('Error selecting model:', error)
    }
  }
)

export const activateModelAtom = atom(
  null,
  async (_get, set, modelId: string) => {
    try {
      // Ollama models don't need to be "loaded" - they're managed by Ollama server
      if (isOllamaModel(modelId)) {
        // Just verify connection is available
        const connectionStatus = await window.ollama.checkConnection()
        if (!connectionStatus.connected) {
          throw new Error(`Ollama is not connected: ${connectionStatus.error || 'Unknown error'}`)
        }
        // Add Ollama model to loaded models list so generateResponse knows it's ready
        const currentLoaded = _get(loadedModelsAtom)
        if (!currentLoaded.includes(modelId)) {
          set(loadedModelsAtom, [...currentLoaded, modelId])
        }
        // Update usage tracking for Ollama models
        const currentUsage = _get(modelUsageAtom)
        const newUsage = new Map(currentUsage)
        newUsage.set(modelId, Date.now())
        set(modelUsageAtom, newUsage)
        return true
      }

      // Local model loading
      const result = await window.models.loadModel(modelId)
      if (result.success) {
        // update loaded models list
        const loadedModels = await window.models.getLoadedModels()
        set(loadedModelsAtom, loadedModels)
        
        // update usage tracking
        const currentUsage = _get(modelUsageAtom)
        const newUsage = new Map(currentUsage)
        newUsage.set(modelId, Date.now())
        set(modelUsageAtom, newUsage)
        return true
      } else {
        // Model loading failed - log and throw error with details
        const errorMessage = result.error 
          ? `${result.error.message}${result.error.details ? ` (${result.error.details})` : ''}`
          : 'Unknown error loading model'
        console.error('Error activating model:', errorMessage, result.error)
        const error: any = new Error(errorMessage)
        error.code = result.error?.code || 'MODEL_LOAD_FAILED'
        throw error
      }
    } catch (error) {
      console.error('Error activating model:', error)
      throw error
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
        try {
          await set(activateModelAtom, modelId)
        } catch (loadError: any) {
          const errorMessage = loadError?.message || `Failed to activate model: ${modelId}`
          const enhancedError = new Error(errorMessage)
          ;(enhancedError as any).code = loadError?.code || 'MODEL_ACTIVATION_FAILED'
          throw enhancedError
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
        // Non-streaming: route to Ollama when needed (note: responseFormat is only supported for local GGUF models)
        if (isOllamaModel(modelId)) {
          const nonStreamRequestId = `nostream_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
          response = await window.ollama.generate(nonStreamRequestId, modelId, prompt, effectiveConfig)
        } else {
          response = await window.models.generateResponse(modelId, prompt, effectiveConfig, {
            responseFormat: options?.responseFormat
          })
        }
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
          // Use Ollama API for Ollama models
          if (isOllamaModel(modelId)) {
            response = await window.ollama.generate(requestId, modelId, prompt, effectiveConfig)
          } else {
            response = await window.models.generateResponseStream(requestId, modelId, prompt, effectiveConfig)
          }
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
          // Fallback for local models only
          if (!isOllamaModel(modelId)) {
            response = await window.models.generateResponse(modelId, prompt, effectiveConfig)
          } else {
            throw streamError
          }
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
