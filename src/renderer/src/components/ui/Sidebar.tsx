import { useRef, useState } from 'react'
import { useAtom } from 'jotai'

import { AddCircleOutline, KeyboardArrowLeft, KeyboardArrowRight, KeyboardArrowDown, BlurOnOutlined, Settings, Storage } from '@mui/icons-material'
import { mainViewAtom, docPanelOpenAtom, docPanelActiveTabAtom } from '@/stores/app'
import { ConversationSummary } from '@shared/types'
import { currentConversationAtom, loadConversationAtom, pinConversationAtom } from '../../stores/conversations'
import { selectedModelAtom } from '../../stores/models'

import { InputSearch } from './InputSearch'
import { ModelSelector, ChatOptionsModal } from "../modals"
import { ChatList } from './ChatsList'
import { MAIN_VIEWS } from '@shared/constants'

interface SidebarProps {
    isOpen: boolean
    onToggle: () => void
}

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {
    
    const [currentConversation] = useAtom(currentConversationAtom)
    const [, setCurrentConversation] = useAtom(currentConversationAtom)
    const [selectedModel] = useAtom(selectedModelAtom)
    const [, loadConversation] = useAtom(loadConversationAtom)
    const [, pinConversation] = useAtom(pinConversationAtom)
    
    const [modalModelsOpen, setModalModelsOpen] = useState(false)
    const [chatOptionsModalOpen, setChatOptionsModalOpen] = useState(false)
    const [selectedConversationForOptions, setSelectedConversationForOptions] = useState<ConversationSummary | null>(null)
    const [searchFilter, setSearchFilter] = useState('')
    const modelsRef = useRef<HTMLButtonElement>(null)
    const chatOptionsButtonRef = useRef<HTMLButtonElement>(null)
    const [docPanelOpen, setDocPanelOpen] = useAtom(docPanelOpenAtom)
    const [docPanelActiveTab, setDocPanelActiveTab] = useAtom(docPanelActiveTabAtom)
    const [mainView, setMainView] = useAtom(mainViewAtom)

    const handleNewConversation = () => {
        setMainView(MAIN_VIEWS.main)
        setCurrentConversation(null)
    }

    const handleSelectConversation = async (conversationId: string) => {
        await loadConversation(conversationId)
        mainView !== MAIN_VIEWS.main && setMainView(MAIN_VIEWS.main)
    }

    const handleOpenOptions = (conversation: ConversationSummary, event: React.MouseEvent) => {
        event.stopPropagation()
        setSelectedConversationForOptions(conversation)
        setChatOptionsModalOpen(true)
        // save button ref for modal position
        chatOptionsButtonRef.current = event.currentTarget as HTMLButtonElement
    }

    const handlePinConversation = async (conversation: ConversationSummary) => {
        const newPinStatus = !conversation.isPinned
        await pinConversation(conversation.id, newPinStatus)
        setChatOptionsModalOpen(false)
    }

    return (
        <aside className={`
            h-full bg-gray-100 text-gray-800 transition-all duration-300 ease-in-out border-r border-gray-200 flex flex-col
            ${isOpen ? 'w-[250px]' : 'w-[80px]'}
        `}>
            <div className="flex items-center justify-between p-4">
                {isOpen && (
                    <span className="text-xl font-bold pl-2 text-blue-700 tracking-wider">Giny</span>
                )}
                <button
                    onClick={onToggle}
                    className={`p-1 hover:bg-gray-200 rounded-xl transition-colors ${!isOpen && 'mx-auto'}`}
                    aria-label={isOpen ? "Amagar" : "Mostrar"}
                >
                    {isOpen ? <KeyboardArrowLeft /> : <KeyboardArrowRight />}
                </button>
            </div>
            
            <div className="p-4">
                <button
                    onClick={handleNewConversation}
                    className={`
                        w-full py-2 px-3 font-medium transition-colors flex items-center rounded-md
                        ${isOpen 
                            ? 'text-gray-100 bg-blue-700 border border-gray-300 hover:bg-blue-800' 
                            : 'text-blue-700 bg-transparent border-transparent hover:text-blue-900'
                        }
                    `}
                >
                    <AddCircleOutline className="w-4 h-4 mr-2" />
                    {isOpen && "Nova Conversa"}
                </button>
            </div>

            <div className={`px-4 pb-4 ${!isOpen && 'flex justify-center'}`}>
                <button
                    onClick={() => {
                        setMainView(MAIN_VIEWS.main)
                        setDocPanelActiveTab(0)
                        setDocPanelOpen(true)
                    }}
                    className={`p-2 transition-colors hover:bg-gray-200 aria-pressed:bg-gray-200 rounded-xl ${isOpen && 'w-full text-sm flex items-center gap-2'}`}
                    aria-pressed={mainView === MAIN_VIEWS.main && docPanelOpen && docPanelActiveTab === 0}
                >
                    <Storage className="text-gray-500" fontSize="small"/>
                    {isOpen && <span>Indexar documents</span>}
                </button>
            </div>
            
            <div className="px-4 pb-4">
                {isOpen ? (
                    // TODO: Extreure com a component reutilitzabe de forma més eficient
                    <div className="bg-gray-100 px-3 py-1 rounded-full border border-gray-500 cursor-pointer hover:bg-gray-200 transition-colors">
                        <button 
                            ref={modelsRef}
                            className="flex items-center space-x-2 w-full"
                            onClick={() => setModalModelsOpen(true)}
                        >
                            <BlurOnOutlined className="text-gray-500 w-4 h-4 flex-shrink-0"/>
                            <span className="text-sm text-gray-600 truncate flex-1">
                                {selectedModel ? selectedModel.name : "Seleccionar model"}
                            </span>
                            <KeyboardArrowDown className="text-gray-500 w-3 h-3 flex-shrink-0"/>
                        </button>
                    </div>
                ) : (
                    <div className="flex justify-center">
                        <button 
                            ref={modelsRef}
                            className="p-1 hover:bg-gray-200 rounded-xl transition-colors"
                            onClick={() => setModalModelsOpen(true)}
                        >
                            <BlurOnOutlined className="text-gray-500"/>
                        </button>
                    </div>
                )}
            </div>
            
            {isOpen && (
                <>
                <div className="pt-2">
                    <InputSearch
                        value={searchFilter}
                        onChange={setSearchFilter}
                    />
                </div>
                <div className="flex-1 overflow-y-auto">
                    <div className="pb-4">
                        <ChatList
                            isSelected={(conversationId: string) =>
                                currentConversation?.id === conversationId ||
                                (chatOptionsModalOpen && selectedConversationForOptions?.id === conversationId)
                            }
                            onSelect={handleSelectConversation}
                            onOpenOptions={handleOpenOptions}
                            searchFilter={searchFilter}
                        />
                    </div>
                </div>
                </>
            )}
            
            {/* Bottom settings button */}
            <div className={`mt-auto p-2 ${!isOpen && 'flex justify-center'}`}>
                <button
                    onClick={() => setMainView(MAIN_VIEWS.settings)}
                    className={`p-2 transition-colors hover:bg-gray-200 aria-pressed:bg-gray-200 rounded-xl ${isOpen && 'w-full text-sm flex items-center gap-2'}`}
                    aria-label="Configuració"
                    aria-pressed={mainView === MAIN_VIEWS.settings}
                >
                    <Settings className="text-gray-500" fontSize="small"/>
                    {isOpen && "Configuració"}
                </button>
            </div>

            <ModelSelector
                isOpen={modalModelsOpen}
                onClose={() => setModalModelsOpen(false)}
                selectedModel={selectedModel || undefined}
                anchorElement={modelsRef.current}
            />

            <ChatOptionsModal
                isOpen={chatOptionsModalOpen}
                onClose={() => setChatOptionsModalOpen(false)}
                conversation={selectedConversationForOptions}
                anchorElement={chatOptionsButtonRef.current}
            />

            

        </aside>
    )
}