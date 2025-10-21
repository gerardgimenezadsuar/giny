import { useState } from 'react'
import { GeneralSettings } from './settings/GeneralSettings'
import { CapacitySettings } from './settings/CapacitySettings'
import { ModelsSettings } from './settings/ModelsSettings'


const TABS = [
    { id: 0, title: 'General' },
    { id: 1, title: 'Models' },
    { id: 2, title: 'Capacitat' },
] as const

type TabId = typeof TABS[number]['id']

export const SettingsInterface = () => {

    const [activeTab, setActiveTab] = useState<TabId>(0)

    const renderActivePanel = () => {
        switch (activeTab) {
            case 0:
                return <GeneralSettings />
            case 1:
                return <ModelsSettings />
            case 2:
                return <CapacitySettings />
        }
    }
    
    return (
        <div className="flex h-full bg-gray-50">
            <div className="flex-1 w-full">
                <div className="px-6 pt-5 bg-transparent">
                    <h1 className="text-lg font-semibold text-gray-900">Configuració</h1>
                    <div role="tablist" aria-label="Settings tabs" className="mt-3 mb-2 flex gap-4">
                        {TABS.map(tab => {
                            const isActive = tab.id === activeTab
                            return (
                                <button
                                    key={tab.id}
                                    id={`settings-tab-${tab.id}`}
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={`settings-panel-${tab.id}`}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`py-1 text-sm font-medium transition-colors ${isActive ? 'text-blue-700' : 'text-gray-500 hover:text-gray-900'} pl-2 pr-2 first:pl-0`}
                                    aria-pressed={isActive}
                                >
                                    <div className="flex flex-col items-center">
                                        <span className="px-1">{tab.title}</span>
                                        <span className={`mt-1 h-0.5 rounded-full bg-blue-600 w-full transform transition-transform duration-200 ease-out origin-center ${isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`} />
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>

                <div className="px-6 py-4">
                    <div
                        id={`settings-panel-${activeTab}`}
                        role="tabpanel"
                        aria-labelledby={`settings-tab-${activeTab}`}
                    >
                        <div className="max-w-5xl w-full pl-2 md:pl-4 pr-6">
                            {renderActivePanel()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
