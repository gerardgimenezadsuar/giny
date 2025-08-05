import { Model, ModelConfig, InferenceRequest, InferenceResponse } from '@shared/types'
import { MODEL_SETTINGS, MEMORY_LIMITS } from '@shared/constants'
import fs from 'fs'
import path from 'path'
import { getAppPaths } from './fileSystem'


const loadedModels = new Map<string, any>()
const modelUsage = new Map<string, number>()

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

export const loadModel = async (modelId: string): Promise<boolean> => {
    try {
        if (loadedModels.has(modelId)) {
            modelUsage.set(modelId, Date.now())
            return true
        }
        if (loadedModels.size >= MEMORY_LIMITS) {
            await unloadLeastUsedModel()
        }

        const model = await loadModelFromFile(modelId)
        loadedModels.set(modelId, model)
        modelUsage.set(modelId, Date.now())
        
        console.log('Model loaded successfully:', modelId)
        return true
    } catch (error) {
        console.error('Error loading model:', error)
        return false
    }
}

export const unloadModel = async (modelId: string): Promise<boolean> => {
    try {
        const model = loadedModels.get(modelId)
        if (model) {
            if (typeof model.dispose === 'function') {
                await model.dispose()
            }
            loadedModels.delete(modelId)
            modelUsage.delete(modelId)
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
    onToken?: (token: string) => void
): Promise<InferenceResponse> => {
    try {
        const model = await ensureModelLoaded(modelId)
        
        if (!model) {
            throw new Error(`Model ${modelId} could not be loaded`)
        }

        const response = await model.generate({
            prompt,
            temperature: config.temperature,
            topP: config.topP,
            topK: config.topK,
            maxTokens: config.maxTokens,
            onToken: onToken
        })
        
        const inferenceResponse: InferenceResponse = {
            text: response.text,
            tokensUsed: response.tokensUsed || 0,
            modelId
        }
        return inferenceResponse
    } catch (error) {
        console.error('Error generating response:', error)
        throw error
    }
}

export const getLoadedModels = (): string[] => {
    return Array.from(loadedModels.keys())
}

const loadModelFromFile = async (modelId: string): Promise<any> => {
    const { modelsPath } = getAppPaths()
    const modelPath = path.join(modelsPath, `${modelId}.gguf`)
    
    if (!fs.existsSync(modelPath)) {
        throw new Error(`Model file not found: ${modelPath}`)
    }

    const { LlamaModel } = require('node-llama-cpp')
    return new LlamaModel({ 
        modelPath,
        contextSize: MODEL_SETTINGS.contextSize,
        threads: MODEL_SETTINGS.threads,
        gpuLayers: MODEL_SETTINGS.gpuLayers
    })
}

const ensureModelLoaded = async (modelId: string): Promise<any> => {
    if (loadedModels.has(modelId)) {
        modelUsage.set(modelId, Date.now())
        return loadedModels.get(modelId)
    }
    
    const success = await loadModel(modelId)
    if (success) {
        return loadedModels.get(modelId)
    }
    return null
}

const unloadLeastUsedModel = async (): Promise<void> => {
    if (modelUsage.size === 0) return
    
    let leastUsedModelId: string | null = null
    let oldestTime = Date.now()
    
    for (const [modelId, lastUsed] of modelUsage.entries()) {
        if (lastUsed < oldestTime) {
            oldestTime = lastUsed
            leastUsedModelId = modelId
        }
    }
    
    if (leastUsedModelId) {
        await unloadModel(leastUsedModelId)
    }
} 