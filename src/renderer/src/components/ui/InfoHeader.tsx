import { Memory, Speed } from "@mui/icons-material"
import { ConfigBtn } from "../buttons/ConfigBtn"
import { useCpuUsage } from "../../hooks/useCpuUsage"
import { getCpuColor } from "../../func"
import { useState, useEffect } from "react"
import { RamInfo } from "@shared/types"


export const InfoHeader = () => {

    const { cpuUsage } = useCpuUsage()
    const [ramInfo, setRamInfo] = useState<RamInfo | null>(null)

    // Get RAM info when the component is mounted
    useEffect(() => {
        window.system.getRam().then(data => {setRamInfo(data)})
    }, [])

    const ramPercentage = ramInfo && ramInfo.total > 0 ? Math.round((ramInfo.used / ramInfo.total) * 100) : 0

    return (
        <div className="p-3 bg-gray-50 border-b border-gray-100">
            <div className="flex items-center justify-between text-xs">
                <div className="flex-1 flex justify-center">
                    <div className="flex items-center space-x-4 md:space-x-6">
                        {/* RAM Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <Memory className="w-3 h-3 md:w-4 md:h-4 text-gray-500" />
                            <span className="text-gray-600 hidden sm:inline">RAM:</span>
                            <span className="font-medium text-gray-600">
                                {ramInfo?.used}/{ramInfo?.total}
                            </span>
                            <span className="text-gray-400 hidden md:inline">({ramPercentage}%)</span>
                        </div>

                        {/* CPU Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <Speed className="w-3 h-3 md:w-4 md:h-4 text-gray-500" fontSize="small" />
                            <span className="text-gray-600 hidden sm:inline">CPU:</span>
                            <span className={`font-medium ${getCpuColor(cpuUsage?.usagePercentage || 0)}`}>
                                {cpuUsage?.usagePercentage || 0}%
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex-shrink-0 ml-2">
                    <ConfigBtn/>
                </div>
            </div>
        </div>
    )
}
