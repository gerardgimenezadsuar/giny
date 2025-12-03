import { useAtom } from 'jotai'
import { settingsActiveTabAtom } from '@/stores/app'

import { GeneralSettings } from './settings/GeneralSettings'
import { CapacitySettings } from './settings/CapacitySettings'
import { ModelsSettings } from './settings/ModelsSettings'
import { OllamaSettings } from './settings/OllamaSettings'


const TABS = [
    { id: 0, title: 'General' },
    { id: 1, title: 'Models' },
    { id: 2, title: 'Ollama' },
    { id: 3, title: 'Capacitat' },
] as const

type TabId = (typeof TABS)[number]['id']

const renderActivePanel = (tabId: TabId) => {
    switch (tabId) {
        case 0:
            return <GeneralSettings />
        case 1:
            return <ModelsSettings />
        case 2:
            return <OllamaSettings />
        case 3:
            return <CapacitySettings />
        default:
            return null
    }
}

export const SettingsInterface = () => {

    const [activeTab, setActiveTab] = useAtom(settingsActiveTabAtom)

    return (
        <div className="flex h-full bg-gray-50">
            <div className="flex-1 flex flex-col h-full">
                <div className="px-6 pt-6 pb-2">
                    <span className="text-lg font-semibold text-gray-900">Configuració</span>
                    <div className="mt-3 mb-2 flex gap-4">
                        {TABS.map(tab => {
                            const isActive = tab.id === activeTab
                            return (
                                <button
                                    key={tab.id}
                                    id={`settings-tab-${tab.id}`}
                                    role="tab"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`tab-base tab-underline ${isActive ? 'tab-active' : 'tab-inactive'} pl-2 pr-2 first:pl-0`}
                                >
                                    {tab.title}
                                </button>
                            )
                        })}
                    </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex-1 overflow-y-auto">
                    <div
                        id={`settings-panel-${activeTab}`}
                        role="tabpanel"
                        aria-labelledby={`settings-tab-${activeTab}`}
                    >
                        <div className="max-w-5xl pl-4">
                            {renderActivePanel(activeTab)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
