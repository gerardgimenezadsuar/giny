
// System info types
export interface CpuUsage {
    usagePercentage: number
    cores: number
}

export interface RamInfo {
    used: number
    total: number
}

// Model types
export interface Model {
    id: string
    name: string
    path?: string
    size?: number
}