import { useState } from 'react'
import { Close } from '@mui/icons-material'
import { IndexedDocsList } from './IndexedDocsList'

interface DocPanelProps {
    onClose: () => void;
}

export const DocPanel = ({ onClose }: DocPanelProps) => {

    const TABS = [
        { id: 0, title: 'Documents' },
        { id: 1, title: 'Indexar' },
        { id: 2, title: 'Cites' },
    ] as const
    type TabId = typeof TABS[number]['id']

    const [activeTab, setActiveTab] = useState<TabId>(0)

    return (
        <div className="w-2/5 border-l border-gray-200 flex flex-col bg-white overflow-hidden">
            <div className="flex-1 overflow-hidden flex flex-col pb-6">
                <div className="px-4 pt-2 pb-2 flex-shrink-0">
                    <div className="flex items-end justify-between gap-2">
                        <div role="tablist" aria-label="Doc tabs" className="flex gap-6 items-end">
                            {TABS.map(tab => {
                                const isActive = tab.id === activeTab
                                return (
                                    <button
                                        key={tab.id}
                                        id={`doc-tab-${tab.id}`}
                                        role="tab"
                                        aria-selected={isActive}
                                        aria-controls={`doc-panel-${tab.id}`}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`relative py-1 text-sm font-medium px-0 transition-colors
                                            after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-0.5 after:bg-blue-600 after:rounded-full after:w-full after:origin-center after:transition-transform after:duration-200 after:ease-out
                                            ${isActive ? 'text-blue-700 after:scale-x-100 after:opacity-100' : 'text-gray-500 hover:text-gray-900 after:scale-x-0 after:opacity-0'}`}
                                        aria-pressed={isActive}
                                    >
                                        {tab.title}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="ml-auto flex items-center gap-2">
                            <button
                                onClick={onClose}
                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                title="Tancar panell"
                                aria-label="Tancar panell"
                            >
                                <Close fontSize="small" />
                            </button>
                        </div>
                    </div>
                </div>

                <div
                    className="flex-1 overflow-y-auto overflow-x-hidden text-sm px-4"
                    id={`doc-panel-${activeTab}`}
                    role="tabpanel"
                    aria-labelledby={`doc-tab-${activeTab}`}
                >
                    {activeTab === 0 && (
                        <IndexedDocsList />
                    )}
                </div>
            </div>
        </div>
    )
}

// TODO: Handle arxius que ja no es troben en local però estan en l'índex
