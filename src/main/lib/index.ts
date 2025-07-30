import { CpuUsage } from '@shared/types'
import os from 'os'
import osUtils from 'node-os-utils'


export const getCpuUsage = async (): Promise<CpuUsage> => {
    const usagePercentage = await osUtils.cpu.usage()

    return {
        usagePercentage: Math.round(usagePercentage),
        cores: os.cpus().length
    }
}
