import { useState, useEffect } from "react"
import { useSetAtom } from "jotai"
import { RamInfo } from "@shared/types"
import { useCpuUsage } from "../../hooks/useCpuUsage"
import { getCpuColor } from "../../func"
import { mainViewAtom, settingsActiveTabAtom, SETTINGS_TABS } from "@renderer/stores/app"
import { MAIN_VIEWS } from "@shared/constants"


export const InfoHeader = () => {

    const { cpuUsage } = useCpuUsage()
    const [ramInfo, setRamInfo] = useState<RamInfo | null>(null)
    const setMainView = useSetAtom(mainViewAtom)
    const setSettingsTab = useSetAtom(settingsActiveTabAtom)

    // Get RAM info when the component is mounted
    useEffect(() => {
        window.system.getRam().then(data => {setRamInfo(data)})
    }, [])

    const ramPercentage = ramInfo && ramInfo.total > 0 ? Math.round((ramInfo.used / ramInfo.total) * 100) : 0

    const handleClick = () => {
        setMainView(MAIN_VIEWS.settings)
        setSettingsTab(SETTINGS_TABS.capacity)
    }

    return (
        <div
            className="py-3 cursor-pointer bg-gray-50 hover:bg-gray-200 transition-colors"
            onClick={handleClick}
        >
            <div className="flex items-center text-xs">
                <div className="flex-1 flex justify-center">
                    <div className="flex items-center space-x-4 md:space-x-6">
                        {/* RAM Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <span className="text-gray-600 hidden sm:inline">RAM:</span>
                            <span className="font-medium text-gray-600">
                                {ramInfo?.used}/{ramInfo?.total}
                            </span>
                            <span className="text-gray-400 hidden md:inline">({ramPercentage}%)</span>
                        </div>

                        {/* CPU Usage */}
                        <div className="flex items-center space-x-1 md:space-x-2">
                            <span className="text-gray-600 hidden sm:inline">CPU:</span>
                            <span className={`font-medium ${getCpuColor(cpuUsage?.usagePercentage || 0)}`}>
                                {cpuUsage?.usagePercentage || 0}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
