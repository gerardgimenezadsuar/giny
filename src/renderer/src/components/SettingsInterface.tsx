import { useAtom } from 'jotai'
import { GeneralSettings } from './settings/GeneralSettings'
import { CapacitySettings } from './settings/CapacitySettings'
import { ModelsSettings } from './settings/ModelsSettings'
import { settingsActiveTabAtom } from '@renderer/stores/app'


const TABS = [
    { id: 0, title: 'General' },
    { id: 1, title: 'Models' },
    { id: 2, title: 'Capacitat' },
] as const

type TabId = typeof TABS[number]['id']

export const SettingsInterface = () => {

    const [activeTab, setActiveTab] = useAtom(settingsActiveTabAtom)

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
            <div className="flex-1">
                <div className="px-6 pt-6">
                    <h1 className="text-lg font-semibold text-gray-900">Configuració</h1>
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

                <div className="px-6 py-4">
                    <div
                        id={`settings-panel-${activeTab}`}
                        role="tabpanel"
                        aria-labelledby={`settings-tab-${activeTab}`}
                    >
                        <div className="max-w-5xl pl-4">
                            {renderActivePanel()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
