import { Model, ModelConfig, InferenceResponse, OllamaModel, OllamaConnectionStatus } from '@shared/types'
import { MODEL_DEFAULTS } from '@shared/constants'

const DEFAULT_OLLAMA_URL = 'http://localhost:11434'

const getOllamaBaseUrl = async (): Promise<string> => DEFAULT_OLLAMA_URL

export const checkOllamaConnection = async (): Promise<OllamaConnectionStatus> => {
    try {
        const baseUrl = await getOllamaBaseUrl()
        const response = await fetch(`${baseUrl}/api/version`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000)
        })
        
        if (!response.ok) {
            return { connected: false, error: `HTTP ${response.status}` }
        }
        
        const data = await response.json()
        return { connected: true, version: data.version }
    } catch (error: any) {
        const message = error?.message || 'Connection failed'
        // Provide helpful error messages
        if (message.includes('ECONNREFUSED') || message.includes('fetch failed')) {
            return { 
                connected: false, 
                error: 'Ollama is not running. Start it with: ollama serve' 
            }
        }
        return { connected: false, error: message }
    }
}

export const getOllamaModels = async (): Promise<Model[]> => {
    const status = await checkOllamaConnection()
    if (!status.connected) {
        return []
    }

    try {
        const baseUrl = await getOllamaBaseUrl()
        const response = await fetch(`${baseUrl}/api/tags`, {
            method: 'GET',
            signal: AbortSignal.timeout(10000)
        })
        
        if (!response.ok) {
            console.error('Failed to fetch Ollama models:', response.status)
            return []
        }
        
        const data = await response.json()
        const ollamaModels: OllamaModel[] = data.models || []
        
        return ollamaModels.map(m => ({
            id: `ollama:${m.name}`,
            name: m.name,
            size: Math.round((m.size / (1024 * 1024 * 1024)) * 100) / 100, // Convert to GB
            backend: 'ollama' as const
        }))
    } catch (error: any) {
        const message = error?.message || ''
        if (message.includes('ECONNREFUSED') || message.includes('fetch failed')) {
            return []
        }
        console.error('Error fetching Ollama models:', error)
        return []
    }
}

export const pullOllamaModel = async (
    modelName: string,
    onProgress?: (status: string, completed?: number, total?: number) => void
): Promise<boolean> => {
    try {
        const baseUrl = await getOllamaBaseUrl()
        const response = await fetch(`${baseUrl}/api/pull`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: modelName, stream: true })
        })
        
        if (!response.ok || !response.body) {
            throw new Error(`Failed to pull model: ${response.status}`)
        }
        
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let sawSuccess = false
        
        while (true) {
            const { done, value } = await reader.read()
            if (done) break
            
            const lines = decoder.decode(value).split('\n').filter(Boolean)
            for (const line of lines) {
                try {
                    const data = JSON.parse(line)
                    if (onProgress) {
                        onProgress(data.status, data.completed, data.total)
                    }
                    if (data.status === 'success') {
                        sawSuccess = true
                    }
                    if (data.error) {
                        throw new Error(data.error)
                    }
                } catch (parseError) {
                    // Ignore JSON parse errors for incomplete chunks
                }
            }
        }

        return sawSuccess
    } catch (error) {
        console.error('Error pulling Ollama model:', error)
        return false
    }
}

export const deleteOllamaModel = async (modelName: string): Promise<boolean> => {
    try {
        const baseUrl = await getOllamaBaseUrl()
        const response = await fetch(`${baseUrl}/api/delete`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: modelName })
        })
        
        return response.ok
    } catch (error) {
        console.error('Error deleting Ollama model:', error)
        return false
    }
}

export const generateOllamaResponse = async (
    modelName: string,
    prompt: string,
    config: ModelConfig,
    onToken?: (token: string) => void
): Promise<InferenceResponse> => {
    const baseUrl = await getOllamaBaseUrl()
    const useStreaming = !!onToken
    
    console.log('[Ollama] Generating response with model:', modelName)
    console.log('[Ollama] Base URL:', baseUrl)
    console.log('[Ollama] Streaming:', useStreaming)
    
    const requestBody = {
        model: modelName,
        prompt: prompt,
        stream: useStreaming,
        options: {
            temperature: config.temperature ?? MODEL_DEFAULTS.temperature,
            top_p: config.topP ?? MODEL_DEFAULTS.topP,
            top_k: config.topK ?? MODEL_DEFAULTS.topK,
            num_predict: config.maxTokens ?? MODEL_DEFAULTS.maxTokens,
            num_ctx: config.contextLength ?? MODEL_DEFAULTS.contextLength
        }
    }
    
    try {
        console.log('[Ollama] Request body:', JSON.stringify(requestBody, null, 2))
        const response = await fetch(`${baseUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        })
        
        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Ollama error (${response.status}): ${errorText}`)
        }
        
        if (useStreaming && response.body) {
            // Streaming response
            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let fullText = ''
            let totalTokens = 0
            
            while (true) {
                const { done, value } = await reader.read()
                if (done) break
                
                const lines = decoder.decode(value).split('\n').filter(Boolean)
                for (const line of lines) {
                    try {
                        const data = JSON.parse(line)
                        if (data.response) {
                            fullText += data.response
                            onToken!(data.response)
                        }
                        if (data.done && data.eval_count) {
                            totalTokens = data.eval_count
                        }
                        if (data.error) {
                            throw new Error(data.error)
                        }
                    } catch (parseError) {
                        // Ignore JSON parse errors for incomplete chunks
                    }
                }
            }
            
            return {
                text: fullText,
                tokensUsed: totalTokens || Math.ceil(fullText.length / 4),
                modelId: `ollama:${modelName}`
            }
        } else {
            // Non-streaming response
            const data = await response.json()
            
            if (data.error) {
                throw new Error(data.error)
            }
            
            return {
                text: data.response || '',
                tokensUsed: data.eval_count || Math.ceil((data.response || '').length / 4),
                modelId: `ollama:${modelName}`
            }
        }
    } catch (error: any) {
        console.error('Error generating Ollama response:', error)
        throw error
    }
}

// Chat completion API (for multi-turn conversations)
export const chatOllama = async (
    modelName: string,
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    config: ModelConfig,
    onToken?: (token: string) => void
): Promise<InferenceResponse> => {
    const baseUrl = await getOllamaBaseUrl()
    const useStreaming = !!onToken
    
    const requestBody = {
        model: modelName,
        messages: messages,
        stream: useStreaming,
        options: {
            temperature: config.temperature ?? MODEL_DEFAULTS.temperature,
            top_p: config.topP ?? MODEL_DEFAULTS.topP,
            top_k: config.topK ?? MODEL_DEFAULTS.topK,
            num_predict: config.maxTokens ?? MODEL_DEFAULTS.maxTokens,
            num_ctx: config.contextLength ?? MODEL_DEFAULTS.contextLength
        }
    }
    
    try {
        const response = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        })
        
        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Ollama chat error (${response.status}): ${errorText}`)
        }
        
        if (useStreaming && response.body) {
            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let fullText = ''
            let totalTokens = 0
            
            while (true) {
                const { done, value } = await reader.read()
                if (done) break
                
                const lines = decoder.decode(value).split('\n').filter(Boolean)
                for (const line of lines) {
                    try {
                        const data = JSON.parse(line)
                        if (data.message?.content) {
                            fullText += data.message.content
                            onToken!(data.message.content)
                        }
                        if (data.done && data.eval_count) {
                            totalTokens = data.eval_count
                        }
                        if (data.error) {
                            throw new Error(data.error)
                        }
                    } catch (parseError) {
                        // Ignore JSON parse errors
                    }
                }
            }
            
            return {
                text: fullText,
                tokensUsed: totalTokens || Math.ceil(fullText.length / 4),
                modelId: `ollama:${modelName}`
            }
        } else {
            const data = await response.json()
            
            if (data.error) {
                throw new Error(data.error)
            }
            
            return {
                text: data.message?.content || '',
                tokensUsed: data.eval_count || Math.ceil((data.message?.content || '').length / 4),
                modelId: `ollama:${modelName}`
            }
        }
    } catch (error: any) {
        console.error('Error in Ollama chat:', error)
        throw error
    }
}

// Check if a model ID is an Ollama model
export const isOllamaModel = (modelId: string): boolean => {
    return modelId.startsWith('ollama:')
}

// Extract the actual model name from the model ID
export const getOllamaModelName = (modelId: string): string => {
    return modelId.replace('ollama:', '')
}
