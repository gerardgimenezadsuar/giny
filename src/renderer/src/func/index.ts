
export const getCpuColor = (usagePercentage: number): string => {
    if (usagePercentage <= 30) {
        return 'text-green-600'
    } else if (usagePercentage <= 70) {
        return 'text-yellow-600'
    } else {
        return 'text-red-600'
    }
}
