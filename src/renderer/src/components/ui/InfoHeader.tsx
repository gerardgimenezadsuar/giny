import { Memory, Speed, Storage } from "@mui/icons-material"
import { ConfigBtn } from "../buttons/ConfigBtn"
import { useCpuUsage } from "../../hooks/useCpuUsage"
import { getCpuColor } from "../../func"

export const InfoHeader = () => {
    const { cpuUsage, loading, error } = useCpuUsage()

    const systemInfo = {
        ram: {
            used: "2.4 GB",
            total: "8.0 GB",
            percentage: 30
        },
        cpu: {
            usage: loading ? "..." : error ? "Error" : `${cpuUsage?.usagePercentage || 0}%`,
            temperature: "65°C"
        },
        storage: {
            used: "156 GB",
            total: "512 GB",
            percentage: 30
        }
    }

    return (
        <div className="p-3 bg-gray-50 border-b border-gray-100">
            <div className="flex items-center justify-between text-xs">
                {/* Información del sistema centrada */}
                <div className="flex-1 flex justify-center">
                    <div className="flex items-center space-x-4 md:space-x-6">
                        {/* RAM Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <Memory className="w-3 h-3 md:w-4 md:h-4 text-gray-500" />
                            <span className="text-gray-600 hidden sm:inline">RAM:</span>
                            <span className="font-medium text-gray-600">
                                {systemInfo.ram.used}/{systemInfo.ram.total}
                            </span>
                            <span className="text-gray-400 hidden md:inline">({systemInfo.ram.percentage}%)</span>
                        </div>

                        {/* CPU Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <Speed className="w-3 h-3 md:w-4 md:h-4 text-gray-500" fontSize="small" />
                            <span className="text-gray-600 hidden sm:inline">CPU:</span>
                            <span className={`font-medium ${getCpuColor(cpuUsage?.usagePercentage || 0)}`}>
                                {systemInfo.cpu.usage}
                            </span>
                            <span className="text-gray-400 hidden md:inline">({systemInfo.cpu.temperature})</span>
                        </div>

                        {/* Storage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <Storage className="w-3 h-3 md:w-4 md:h-4 text-gray-500" fontSize="small" />
                            <span className="text-gray-600 hidden lg:inline">Almacenamiento:</span>
                            <span className="font-medium text-gray-600">
                                {systemInfo.storage.used}/{systemInfo.storage.total}
                            </span>
                            <span className="text-gray-400 hidden md:inline">({systemInfo.storage.percentage}%)</span>
                        </div>
                    </div>
                </div>

                {/* Botón de configuración */}
                <div className="flex-shrink-0 ml-2">
                    <ConfigBtn/>
                </div>
            </div>
        </div>
    )
}
