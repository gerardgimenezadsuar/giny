import { CpuUsage, RamInfo, Model } from '@shared/types'
import os from 'os'
import osUtils from 'node-os-utils'
import fs from 'fs'
import path from 'path'
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'

export const getCpuUsage = async (): Promise<CpuUsage> => {
    const usagePercentage = await osUtils.cpu.usage()

    return {
        usagePercentage: Math.round(usagePercentage),
        cores: os.cpus().length
    }
}

export const getRamInfo = async (): Promise<RamInfo> => {
    const memInfo = await osUtils.mem.info()
    const usedGB = memInfo.usedMemMb / 1024
    const totalGB = memInfo.totalMemMb / 1024
    
    return {
        used: Math.round(usedGB * 100) / 100,
        total: Math.round(totalGB * 100) / 100
    }
}

export const checkModels = async (): Promise<boolean> => {
    try {
        let modelsPath: string
        if (is.dev) {
            modelsPath = path.join(process.cwd(), 'models')
        } else { // production
            const userDataPath = app.getPath('userData')
            modelsPath = path.join(userDataPath, 'models')
        }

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
        let modelsPath: string
        if (is.dev) {
            modelsPath = path.join(process.cwd(), 'models')
        } else { // production
            const userDataPath = app.getPath('userData')
            modelsPath = path.join(userDataPath, 'models')
        }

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
