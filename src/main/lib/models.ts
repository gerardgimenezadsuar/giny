import { Model, ModelConfig, InferenceResponse, GenerationOptions } from '@shared/types'
import { MODEL_DEFAULTS, MODEL_SETTINGS, DEFAULT_MAX_LOADED_MODELS, MAX_MAX_LOADED_MODELS } from '@shared/constants'
import fs from 'fs'
import path from 'path'
import { getAppPaths } from './fileSystem'
import { loadSettings } from './settings'


interface LlamaInstance {
    loadModel: (config: any) => Promise<any>
    createGrammarForJsonSchema?: (schema: any) => Promise<any>
}

interface NodeLlamaCpp {
    getLlama: () => Promise<LlamaInstance>
    LlamaChatSession: any
}

const cloneJson = <T>(value: T): T => JSON.parse(JSON.stringify(value ?? {}))

let llamaInstance: LlamaInstance | null = null
let nodeLlamaCpp: NodeLlamaCpp | null = null

interface LoadedModel {
    model: any
    context: any
    session: any
    lastUsed: number
    contextSize: number
    estimatedTokensUsed: number
}

const isContextLimitError = (error: any): boolean => {
    const message = (error?.message || '').toString().toLowerCase()
    return (
        message.includes('kv slot') ||
        message.includes('context window') ||
        message.includes('context size')
    )
}

// dynamic import llama cpp
const initNodeLlamaCpp = async (): Promise<NodeLlamaCpp> => {
    if (!nodeLlamaCpp) {
        nodeLlamaCpp = await import('node-llama-cpp')
    }
    return nodeLlamaCpp
}

const getLlamaInstance = async (): Promise<LlamaInstance> => {
    if (!llamaInstance) {
        const { getLlama } = await initNodeLlamaCpp()
        llamaInstance = await getLlama()
    }
    return llamaInstance
}

const loadedModels = new Map<string, LoadedModel>()
const FALLBACK_CONTEXT_SIZE = 4096

const approximateTokenCount = (text: string): number =>
    Math.max(1, Math.ceil((text || '').length / 4))

const isOutOfDeviceMemoryError = (error: any): boolean => {
    const msg = (error?.message || '').toString().toLowerCase()
    return msg.includes('outofdevicememory') || msg.includes('vk_error_out_of_device_memory')
}

const clearChatHistory = async (loadedModel: LoadedModel): Promise<void> => {
    try {
        if (loadedModel.session?.resetChatHistory) {
            await loadedModel.session.resetChatHistory()
        }
        const seq = typeof loadedModel.context?.getSequence === 'function'
            ? loadedModel.context.getSequence()
            : null
        if (seq && typeof seq.clearHistory === 'function') {
            await seq.clearHistory()
        }
    } catch (resetError) {
        console.error('Error resetting model context:', resetError)
    }
}

const createGrammarForResponseFormat = async (
    loadedModel: LoadedModel,
    responseFormat?: GenerationOptions['responseFormat']
): Promise<any | undefined> => {
    if (!responseFormat || responseFormat.type !== 'json_schema') {
        return undefined
    }
    const schema = responseFormat.schema
    if (!schema || typeof schema !== 'object') {
        return undefined
    }

    const owningModel: any = loadedModel.model
    const owningLlama = owningModel?.llama

    try {
        if (owningLlama && typeof owningLlama.createGrammarForJsonSchema === 'function') {
            return await owningLlama.createGrammarForJsonSchema(cloneJson(schema))
        }
        const fallback = await getLlamaInstance()
        if (fallback?.createGrammarForJsonSchema) {
            return await fallback.createGrammarForJsonSchema(cloneJson(schema))
        }
    } catch (error) {
        console.error('Failed to prepare JSON schema grammar:', error)
    }

    return undefined
}

export const checkModels = async (): Promise<boolean> => {
    try {
        const { modelsPath } = getAppPaths()

        if (!fs.existsSync(modelsPath)) {
            console.error(`Models directory not found: ${modelsPath}`)
            return false
        }
        const files = fs.readdirSync(modelsPath)
        const modelFiles = files.filter(file => file.endsWith('.gguf'))
        return modelFiles.length > 0
    } catch (error) {
        console.error('Error checking models:', error)
        return false
    }
}

export const getAvailableModels = async (): Promise<Model[]> => {
    try {
        const { modelsPath } = getAppPaths()

        if (!fs.existsSync(modelsPath)) {
            console.error(`Models directory not found: ${modelsPath}`)
            return []
        }

        const files = fs.readdirSync(modelsPath)
        const modelFiles = files.filter(file => file.endsWith('.gguf'))
        
        const models: Model[] = modelFiles.map(file => {
            const filePath = path.join(modelsPath, file)
            const stats = fs.statSync(filePath)
            const sizeInGB = stats.size / (1024 * 1024 * 1024)
            
            const name = file.replace('.gguf', '').replace(/[-_]/g, ' ')
            
            return {
                id: file.replace('.gguf', ''),
                name: name.charAt(0).toUpperCase() + name.slice(1),
                path: filePath,
                size: Math.round(sizeInGB * 100) / 100
            }
        })

        return models
    } catch (error) {
        console.error('Error getting available models:', error)
        return []
    }
}

// Check if model name suggests it's a vision-capable model
const isVisionModel = (modelId: string): boolean => {
    const lowerId = modelId.toLowerCase()
    // Check for common vision model indicators
    return lowerId.includes('ministral-3') || 
           lowerId.includes('vision') || 
           lowerId.includes('multimodal')
}

export const loadModel = async (modelId: string): Promise<boolean> => {
    try {
        // check if the model is already loaded
        if (loadedModels.has(modelId)) {
            const loadedModel = loadedModels.get(modelId)!
            loadedModel.lastUsed = Date.now()
            return true
        }

        // Check for vision-capable models and warn
        if (isVisionModel(modelId)) {
            console.warn(`Warning: ${modelId} appears to be a vision-capable model. Vision models may not be fully supported by node-llama-cpp.`)
        }

        // unload least used model if memory limit is reached
        const maxModels = await getMaxLoadedModels()
        if (loadedModels.size >= maxModels) {
            await unloadLeastUsedModel()
        }

        const { modelsPath } = getAppPaths()
        const modelPath = path.join(modelsPath, `${modelId}.gguf`)
        
        if (!fs.existsSync(modelPath)) {
            const error = new Error(`Model file not found: ${modelPath}`)
            ;(error as any).code = 'MODEL_NOT_FOUND'
            throw error
        }

        // Check if file is readable and has content
        try {
            const stats = fs.statSync(modelPath)
            if (stats.size === 0) {
                const error = new Error(`Model file is empty: ${modelPath}`)
                ;(error as any).code = 'MODEL_FILE_EMPTY'
                throw error
            }
        } catch (statError: any) {
            if (statError.code !== 'MODEL_FILE_EMPTY') {
                const error = new Error(`Cannot access model file: ${modelPath}. ${statError.message}`)
                ;(error as any).code = 'MODEL_FILE_ACCESS_ERROR'
                throw error
            }
            throw statError
        }

        const llama = await getLlamaInstance()

        type LlamaLoadConfig = {
            modelPath: string
            contextSize: number
            threads: number
            gpuLayers: number | 'auto'
            defaultContextFlashAttention: boolean
        }

        const baseConfig: LlamaLoadConfig = {
            modelPath,
            contextSize: MODEL_SETTINGS.contextSize,
            threads: MODEL_SETTINGS.threads,
            gpuLayers: MODEL_SETTINGS.gpuLayers as number | 'auto',
            defaultContextFlashAttention: MODEL_SETTINGS.flashAttention
        }
        const fallbackConfig: LlamaLoadConfig = {
            ...baseConfig,
            contextSize: Math.min(baseConfig.contextSize, FALLBACK_CONTEXT_SIZE),
            gpuLayers: 0, // CPU-only fallback
            defaultContextFlashAttention: false
        }
        const loadWithConfig = async (config: LlamaLoadConfig) => llama.loadModel(config)

        let model: any
        let configUsed: LlamaLoadConfig = baseConfig
        try {
            model = await loadWithConfig(baseConfig)
        } catch (error: any) {
            if (isOutOfDeviceMemoryError(error)) {
                console.warn('GPU out of memory loading model, retrying with CPU and smaller context')
                try {
                    model = await loadWithConfig(fallbackConfig)
                    configUsed = fallbackConfig
                } catch (fallbackError: any) {
                    const enhancedError = new Error(
                        `Failed to load model ${modelId}. GPU out of memory and CPU fallback also failed. ` +
                        `Original error: ${error.message}. Fallback error: ${fallbackError.message}`
                    )
                    ;(enhancedError as any).code = 'MODEL_LOAD_FAILED'
                    ;(enhancedError as any).originalError = error
                    ;(enhancedError as any).fallbackError = fallbackError
                    throw enhancedError
                }
            } else {
                // Enhance error message with more context
                const errorMessage = error?.message || 'Unknown error'
                const enhancedError = new Error(
                    `Failed to load model ${modelId}: ${errorMessage}. ` +
                    `This may be due to: incompatible model format, corrupted file, or unsupported model architecture. ` +
                    (isVisionModel(modelId) 
                        ? `Note: This appears to be a vision-capable model, which may not be fully supported by node-llama-cpp.`
                        : '')
                )
                ;(enhancedError as any).code = 'MODEL_LOAD_FAILED'
                ;(enhancedError as any).originalError = error
                throw enhancedError
            }
        }

        // create context and session - llama cpp docs for more info
        let context: any
        let session: any
        try {
            context = await model.createContext()
            const { LlamaChatSession } = await initNodeLlamaCpp()
            session = new LlamaChatSession({
                contextSequence: context.getSequence()
            })
        } catch (error: any) {
            // Clean up model if context creation fails
            try {
                if (model && typeof model.dispose === 'function') {
                    await model.dispose()
                }
            } catch (disposeError) {
                console.error('Error disposing model after context creation failure:', disposeError)
            }
            const enhancedError = new Error(
                `Failed to create context/session for model ${modelId}: ${error?.message || 'Unknown error'}`
            )
            ;(enhancedError as any).code = 'CONTEXT_CREATION_FAILED'
            ;(enhancedError as any).originalError = error
            throw enhancedError
        }

        loadedModels.set(modelId, {
            model,
            context,
            session,
            lastUsed: Date.now(),
            contextSize: typeof (configUsed as any)?.contextSize === 'number'
                ? (configUsed as any).contextSize
                : MODEL_SETTINGS.contextSize,
            estimatedTokensUsed: 0
        })
        return true
    } catch (error: any) {
        console.error('Error loading model:', error)
        // Re-throw the error so it can be caught and handled by the caller
        throw error
    }
}

export const unloadModel = async (modelId: string): Promise<boolean> => {
    try {
        const loadedModel = loadedModels.get(modelId)
        if (loadedModel) {
            if (loadedModel.context && typeof loadedModel.context.dispose === 'function') {
                await loadedModel.context.dispose()
            }
            if (loadedModel.model && typeof loadedModel.model.dispose === 'function') {
                await loadedModel.model.dispose()
            }
            loadedModels.delete(modelId)
            return true
        }
        return false
    } catch (error) {
        console.error('Error unloading model:', error)
        return false
    }
}

export const generateResponse = async (
    modelId: string,
    prompt: string,
    config: ModelConfig,
    onToken?: (token: string) => void,
    options?: GenerationOptions
): Promise<InferenceResponse> => {
    let loadedModel: LoadedModel | null = null
    let structuredOutput: unknown = undefined
    const responseFormat = options?.responseFormat
    try {
        loadedModel = await ensureModelLoaded(modelId)
        
        if (!loadedModel) {
            throw new Error(`Model ${modelId} could not be loaded`)
        }
        
        loadedModel.lastUsed = Date.now()

        // Proactive guard: if we are close to the context window, clear history before generating.
        const contextSize = typeof loadedModel.contextSize === 'number'
            ? loadedModel.contextSize
            : MODEL_SETTINGS.contextSize
        const promptTokens = approximateTokenCount(prompt)
        const requestedTokens = typeof config?.maxTokens === 'number'
            ? config.maxTokens
            : MODEL_DEFAULTS.maxTokens
        const safetyBuffer = Math.max(128, Math.floor(contextSize * 0.05))
        const projectedTotal = loadedModel.estimatedTokensUsed + promptTokens + requestedTokens
        const softLimit = Math.max(256, contextSize - safetyBuffer)

        if (projectedTotal > softLimit) {
            console.warn(
                `Context near limit (${projectedTotal}/${contextSize}); resetting chat history before generation`
            )
            await clearChatHistory(loadedModel)
            loadedModel.estimatedTokensUsed = 0
        }

        const availableAfterPrompt = contextSize - safetyBuffer - loadedModel.estimatedTokensUsed - promptTokens
        const maxTokensBudget = Math.max(1, availableAfterPrompt)
        if (maxTokensBudget < requestedTokens) {
            console.warn(
                `Limiting generation to ${maxTokensBudget} tokens to fit context window (requested ${requestedTokens})`
            )
        }
        const effectiveMaxTokens = Math.max(1, Math.min(requestedTokens, maxTokensBudget))

        let tokensUsed = 0
        let generatedText = ''

        const grammar = await createGrammarForResponseFormat(loadedModel, responseFormat)

        if (onToken) {
            // streaming responses
            const response = await loadedModel.session.prompt(prompt, {
                temperature: config.temperature,
                topP: config.topP,
                topK: config.topK,
                maxTokens: effectiveMaxTokens,
                grammar,
                onTextChunk: (chunk: string) => {
                    generatedText += chunk
                    onToken(chunk)
                }
            })
            generatedText = response
            tokensUsed = approximateTokenCount(generatedText)
        } else {
            // non-streaming responses
            const response = await loadedModel.session.prompt(prompt, {
                temperature: config.temperature,
                topP: config.topP,
                topK: config.topK,
                maxTokens: effectiveMaxTokens,
                grammar
            })
            generatedText = response
            // estimate token count (approximation)
            tokensUsed = approximateTokenCount(generatedText)
        }

        if (responseFormat?.type === 'json_schema') {
            try {
                structuredOutput = JSON.parse(generatedText)
            } catch (err) {
                console.warn('Failed to parse structured response', err)
            }
        }
        loadedModel.estimatedTokensUsed = Math.min(
            contextSize,
            loadedModel.estimatedTokensUsed + promptTokens + tokensUsed
        )
        
        const inferenceResponse: InferenceResponse = {
            text: generatedText,
            tokensUsed,
            modelId,
            structured: structuredOutput
        }
        return inferenceResponse
    } catch (error: any) {
        if (loadedModel && isContextLimitError(error)) {
            console.warn('Context window is full; resetting chat history for model', modelId)
            // The context window is full. Reset the chat history to free KV slots for the next request.
            await clearChatHistory(loadedModel)
            loadedModel.estimatedTokensUsed = 0

            const contextLimitError: any = new Error('context_limit')
            contextLimitError.code = 'context_limit'
            contextLimitError.originalMessage = (error as Error)?.message
            throw contextLimitError
        }

        console.error('Error generating response:', error)
        throw error
    }
}

export const getLoadedModels = (): string[] => {
    return Array.from(loadedModels.keys())
}

const getMaxLoadedModels = async (): Promise<number> => {
    try {
        const s = await loadSettings()
        const raw = typeof s.maxLoadedModels === 'number' ? s.maxLoadedModels : DEFAULT_MAX_LOADED_MODELS
        return Math.max(1, Math.min(MAX_MAX_LOADED_MODELS, raw))
    } catch {
        return DEFAULT_MAX_LOADED_MODELS
    }
}

export const enforceLoadedModelsLimit = async (limit?: number): Promise<string[]> => {
    const max = typeof limit === 'number'
        ? Math.max(1, Math.min(MAX_MAX_LOADED_MODELS, limit))
        : await getMaxLoadedModels()

    const unloadedIds: string[] = []
    while (loadedModels.size > max) {
        const id = await unloadLeastUsedModel()
        if (id) unloadedIds.push(id)
    }
    return unloadedIds
}

const ensureModelLoaded = async (modelId: string): Promise<LoadedModel | null> => {
    if (loadedModels.has(modelId)) {
        const loadedModel = loadedModels.get(modelId)!
        loadedModel.lastUsed = Date.now()
        if (typeof loadedModel.contextSize !== 'number') {
            loadedModel.contextSize = MODEL_SETTINGS.contextSize
        }
        if (typeof loadedModel.estimatedTokensUsed !== 'number') {
            loadedModel.estimatedTokensUsed = 0
        }
        return loadedModel
    }
    
    const success = await loadModel(modelId)
    if (success) {
        return loadedModels.get(modelId) || null
    }
    return null
}

const unloadLeastUsedModel = async (): Promise<string | null> => {
    if (loadedModels.size === 0) return null
    
    let leastUsedModelId: string | null = null
    let oldestTime = Date.now()
    
    for (const [modelId, loadedModel] of loadedModels.entries()) {
        if (loadedModel.lastUsed < oldestTime) {
            oldestTime = loadedModel.lastUsed
            leastUsedModelId = modelId
        }
    }
    
    if (leastUsedModelId) {
        await unloadModel(leastUsedModelId)
        return leastUsedModelId
    }
    return null
}

// Utility functions
export const createChatSession = async (modelId: string): Promise<any | null> => {
    const loadedModel = loadedModels.get(modelId)
    if (!loadedModel) {
        return null
    }
    
    // create a new session with the existing context
    const { LlamaChatSession } = await initNodeLlamaCpp()
    return new LlamaChatSession({
        contextSequence: loadedModel.context.getSequence()
    })
}

export const getModelInfo = async (modelId: string) => {
    const loadedModel = loadedModels.get(modelId)
    if (!loadedModel) {
        return null
    }
    
    return {
        modelId,
        isLoaded: true,
        lastUsed: loadedModel.lastUsed,
    }
}

export const disposeAllModels = async (): Promise<void> => {
    try {
        const modelIds = Array.from(loadedModels.keys())
        for (const modelId of modelIds) {
            await unloadModel(modelId)
        }
    } catch (error) {
        console.error('Error disposing all models:', error)
        throw error
    }
}
