import { CpuUsage, RamInfo } from '@shared/types'
import os from 'os'
import osUtils from 'node-os-utils'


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