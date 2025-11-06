import { useAtom } from 'jotai'
import { Close } from '@mui/icons-material'
import { docPanelActiveTabAtom } from '@renderer/stores/app';

import { IndexedDocsList } from './IndexedDocsList'
import { FragmentViewer } from './FragmentViewer';
import { Indexer } from './Indexer'


interface DocPanelProps {
    onClose: () => void;
}

const TABS = [
    { id: 0, title: 'Documents' },
    { id: 1, title: 'Indexar' },
    { id: 2, title: 'Fragments' },
] as const

export const DocPanel = ({ onClose }: DocPanelProps) => {

    const [activeTab, setActiveTab] = useAtom(docPanelActiveTabAtom)

    const renderActiveTab = () => {
        switch (activeTab) {
            case 0:
                return <IndexedDocsList />
            case 1:
                return <Indexer />
            case 2:
                return <FragmentViewer />
            default:
                return null
        }
    }

    return (
        <div className="w-2/5 border-l flex flex-col bg-white overflow-hidden">
            <div className="flex-1 overflow-hidden flex flex-col pb-6">
                <div className="px-4 py-2 flex-shrink-0">
                    <div className="flex justify-between gap-2">
                        <div className="flex gap-6 items-end">
                            {TABS.map(tab => {
                                const isActive = tab.id === activeTab
                                return (
                                    <button
                                        key={tab.id}
                                        role="tab"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`tab-base tab-underline ${isActive ? 'tab-active' : 'tab-inactive'}`}
                                    >
                                        {tab.title}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={onClose}
                                className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                            >
                                <Close fontSize="small" />
                            </button>
                        </div>
                    </div>
                </div>

                <div
                    className="flex-1 overflow-y-auto overflow-x-hidden text-sm px-4"
                >
                    {renderActiveTab()}
                </div>
            </div>
        </div>
    )
}

// TODO: Handle arxius que ja no es troben en local però estan en l'índex
