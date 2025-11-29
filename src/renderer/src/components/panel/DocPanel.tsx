import { useCallback, useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { Close } from '@mui/icons-material'
import { MIN_DOC_WIDTH, MIN_MAIN_WIDTH } from '@shared/constants'
import { docPanelActiveTabAtom, docPanelWidthAtom } from '@/stores/app';
import { selectedCitationAtom } from '@/stores/rag'

import { FragmentViewer } from './FragmentViewer';
import { Indexer } from './Indexer'
import { SearchPanel } from './SearchPanel'


interface DocPanelProps {
    onClose: () => void;
}

const TABS = [
    { id: 0, title: 'Context' },
    { id: 1, title: 'Fragments' },
    { id: 2, title: 'Cerca' },
] as const

export const DocPanel = ({ onClose }: DocPanelProps) => {

    const [activeTab, setActiveTab] = useAtom(docPanelActiveTabAtom)
    const [panelWidth, setPanelWidth] = useAtom(docPanelWidthAtom)
    const selectedCitation = useAtomValue(selectedCitationAtom)

    const startResize = useCallback((e: React.MouseEvent) => {
        e.preventDefault()
        let latestWidth = panelWidth
        const onMouseMove = (ev: MouseEvent) => {
            const desiredWidth = window.innerWidth - ev.clientX
            const maxWidth = Math.max(MIN_DOC_WIDTH, window.innerWidth - MIN_MAIN_WIDTH)
            const displayWidth = Math.min(Math.max(desiredWidth, MIN_DOC_WIDTH), maxWidth)
            latestWidth = displayWidth
            setPanelWidth(displayWidth)
        }

        const onMouseUp = () => {
            window.removeEventListener('mousemove', onMouseMove)
            window.removeEventListener('mouseup', onMouseUp)
            const maxWidth = Math.max(MIN_DOC_WIDTH, window.innerWidth - MIN_MAIN_WIDTH)
            const toSave = Math.min(Math.max(latestWidth, MIN_DOC_WIDTH), maxWidth)
            void window.settings.update({ docPanelWidth: toSave }).catch(() => {})
        }

        window.addEventListener('mousemove', onMouseMove)
        window.addEventListener('mouseup', onMouseUp)
    }, [setPanelWidth, panelWidth])

    // hide fragments tab if there is no selected citation
    useEffect(() => {
        if (activeTab === 1 && !selectedCitation) {
            setActiveTab(0)
        }
    }, [activeTab, selectedCitation, setActiveTab])

    return (
        <div
            className="relative border-l flex flex-col bg-white overflow-hidden min-w-[MIN_DOC_WIDTH] max-w-[calc(100%_-_MIN_MAIN_WIDTH)]"
            style={{ width: panelWidth }}
        >
            <div
                onMouseDown={startResize}
                className="absolute left-0 top-0 h-full w-1 cursor-col-resize select-none hover:bg-gray-200 z-50"
                role="separator"
            />
            <div className="flex-1 overflow-hidden flex flex-col pb-6">
                <div className="px-4 py-2 flex-shrink-0">
                    <div className="flex justify-between gap-2">
                        <div className="flex gap-6 items-end">
                            {TABS
                                .filter(tab => tab.id !== 1 || !!selectedCitation)
                                .map(tab => {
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

                <div className="flex-1 overflow-y-auto overflow-x-hidden px-4">
                    <div className={activeTab === 0 ? 'block h-full' : 'hidden'}>
                        <Indexer />
                    </div>
                    <div className={activeTab === 1 ? 'block h-full' : 'hidden'}>
                        <FragmentViewer />
                    </div>
                    <div className={activeTab === 2 ? 'block h-full' : 'hidden'}>
                        <SearchPanel />
                    </div>
                </div>
            </div>
        </div>
    )
}
