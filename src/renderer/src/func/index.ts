
export const getCpuColor = (usagePercentage: number): string => {
    if (usagePercentage <= 30) {
        return 'text-green-600'
    } else if (usagePercentage <= 70) {
        return 'text-yellow-600'
    } else {
        return 'text-red-600'
    }
}

export const getEstimatedLoadTime = (model: any) => {
    if (!model?.size) return 3
    const sizeInGB = parseFloat(model.size)
    
    if (sizeInGB < 1) return 1.5
    if (sizeInGB < 3) return 3
    if (sizeInGB < 7) return 5
    return 7
}

export const formatBytes = (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    let value = bytes
    let unitIndex = 0
    while (value >= 1024 && unitIndex < units.length - 1) {
      value /= 1024
      unitIndex++
    }
    const decimals = value < 10 && unitIndex > 0 ? 1 : 0
    return `${value.toFixed(decimals)} ${units[unitIndex]}`
}

// docs paths
export const compactDir = (dir: string): string => {
    if (!dir) return ''
    const parts = dir.split(/[\/\\]/).filter(Boolean)
    if (parts.length <= 2) return dir
    const lastTwo = parts.slice(-2).join('/')
    return `…/${lastTwo}/`
}

export const splitPathFromFileName = (pathString: string): { dir: string; name: string } => {
    const parts = pathString.split(/[\/\\]/)
    const name = parts.pop() || ''
    const dir = pathString.slice(0, pathString.length - name.length)
    return { dir, name }
}

export const getLastFolder = (dirPath: string): string => {
    const parts = dirPath
        .replace(/[\/]+$/, '')
        .split(/[\/\\]/)
        .filter(Boolean)
    return parts.length ? parts[parts.length - 1] : dirPath
}

// shorter ui path for parent folders: "C:/Users/Documents/Projects/x" -> ".../Documents / Projects"
export const getFolderShortPath = (folderPath: string): string => {
    if (!folderPath) return ''
    const parts = folderPath.split(/[\\/]/).filter(Boolean)
    if (parts.length <= 1) return ''
    const parents = parts.slice(Math.max(0, parts.length - 3), parts.length - 1)
    if (parents.length === 0) return ''
    const short = parents.join(' / ')
    const hasMoreLevels = parts.length > parents.length + 1
    return (hasMoreLevels ? '.../' : '') + short
}