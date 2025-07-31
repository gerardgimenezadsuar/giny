import { CpuUsage, RamInfo } from '@shared/types'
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
