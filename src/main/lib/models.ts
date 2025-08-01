import { Model } from '@shared/types'
import { promises as fs } from 'fs'
import { join } from 'path'
import { getAppPaths } from './fileSystem'


export const checkModels = async (): Promise<boolean> => {
    try {
        const { modelsPath } = getAppPaths()

        if (!(await fs.access(modelsPath).catch(() => false))) {
            console.error(`Models directory not found: ${modelsPath}`)
            return false
        }
        
        const files = await fs.readdir(modelsPath)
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

        if (!(await fs.access(modelsPath).catch(() => false))) {
            console.error(`Models directory not found: ${modelsPath}`)
            return []
        }

        const files = await fs.readdir(modelsPath)
        const modelFiles = files.filter(file => file.endsWith('.gguf'))
        
        const models: Model[] = await Promise.all(
            modelFiles.map(async (file) => {
                const filePath = join(modelsPath, file)
                const stats = await fs.stat(filePath)
                const sizeInGB = stats.size / (1024 * 1024 * 1024)
                
                const name = file.replace('.gguf', '').replace(/[-_]/g, ' ')
                
                return {
                    id: file.replace('.gguf', ''),
                    name: name.charAt(0).toUpperCase() + name.slice(1),
                    path: filePath,
                    size: Math.round(sizeInGB * 100) / 100
                }
            })
        )

        return models
    } catch (error) {
        console.error('Error getting available models:', error)
        return []
    }
} 