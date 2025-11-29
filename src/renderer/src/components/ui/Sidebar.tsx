import { useCallback, useEffect, useRef, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { AddCircleOutline, KeyboardArrowLeft, KeyboardArrowRight, KeyboardArrowDown, BlurOnOutlined, Settings, Storage, Search } from '@mui/icons-material'
import { ConversationSummary } from '@shared/types'
import { MAIN_VIEWS } from '@shared/constants'
import { mainViewAtom, docPanelOpenAtom, docPanelActiveTabAtom } from '@/stores/app'
import { currentConversationAtom, loadConversationAtom } from '@/stores/conversations'
import { selectedModelAtom } from '@/stores/models'
import { projectsIndexAtom } from '@/stores/projects'

import { InputSearch } from '@/components/ui/InputSearch'
import { ModelSelector, ChatOptionsModal, CreateProjectModal } from '@/components/modals'
import { ChatList } from '@/components/ui/ChatsList'
import { ProjectList } from '@/components/ui/ProjectList'
import { NewProjectButton } from '@/components/buttons/NewProjectButton'


interface SidebarProps {
    isOpen: boolean
    onToggle: () => void
}

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {
    
    const [currentConversation] = useAtom(currentConversationAtom)
    const [, setCurrentConversation] = useAtom(currentConversationAtom)
    const [selectedModel] = useAtom(selectedModelAtom)
    const [, loadConversation] = useAtom(loadConversationAtom)
    const [docPanelOpen, setDocPanelOpen] = useAtom(docPanelOpenAtom)
    const [docPanelActiveTab, setDocPanelActiveTab] = useAtom(docPanelActiveTabAtom)
    const [mainView, setMainView] = useAtom(mainViewAtom)
    const projectsIndex = useAtomValue(projectsIndexAtom)
    
    const [modalModelsOpen, setModalModelsOpen] = useState(false)
    const [createProjectOpen, setCreateProjectOpen] = useState(false)
    const [chatOptionsModalOpen, setChatOptionsModalOpen] = useState(false)
    const [selectedConversationForOptions, setSelectedConversationForOptions] = useState<ConversationSummary | null>(null)
    const [searchFilter, setSearchFilter] = useState('')
    const [projectsOpen, setProjectsOpen] = useState(false)
    const [conversationsOpen, setConversationsOpen] = useState(false)

    const modelsRef = useRef<HTMLButtonElement>(null)
    const chatOptionsButtonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (projectsIndex.length > 0) {
            setProjectsOpen(true)
        }
    }, [projectsIndex.length])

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

    const handleOpenCreateProject = useCallback(() => setCreateProjectOpen(true), [])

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

            <div className={`px-4 pb-2 ${!isOpen && 'flex justify-center'}`}>
                <button
                    onClick={() => {
                        setMainView(MAIN_VIEWS.main)
                        setDocPanelActiveTab(2)
                        setDocPanelOpen(true)
                    }}
                    className={`p-2 transition-colors hover:bg-gray-200 aria-pressed:bg-gray-200 rounded-xl ${isOpen && 'w-full text-sm flex items-center gap-2'}`}
                    aria-pressed={mainView === MAIN_VIEWS.main && docPanelOpen && docPanelActiveTab === 2}
                >
                    <Search className="text-gray-500" fontSize="small"/>
                    {isOpen && <span>Cercar documents</span>}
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

            {projectsIndex.length === 0 && (
                <div className={`px-4 pb-4 ${!isOpen && 'flex justify-center'}`}>
                    <NewProjectButton onClick={handleOpenCreateProject} />
                </div>
            )}
            
            {isOpen && (
                <div className="flex-1 overflow-hidden">
                    <div className="h-full overflow-y-auto">
                        {projectsIndex.length > 0 && (
                            <>
                                <div className="px-4">
                                    <SectionToggle
                                        label="Projectes"
                                        isOpen={projectsOpen}
                                        onToggle={() => setProjectsOpen((prev) => !prev)}
                                    />
                                </div>
                                {projectsOpen && (
                                    <div className="pb-2">
                                        <ProjectList />
                                    </div>
                                )}
                            </>
                        )}
                        <div className="px-4">
                            <SectionToggle
                                label="Converses"
                                isOpen={conversationsOpen}
                                onToggle={() => setConversationsOpen((prev) => !prev)}
                            />
                        </div>
                        {conversationsOpen && (
                            <>
                                <div className="pt-2">
                                    <InputSearch
                                        value={searchFilter}
                                        onChange={setSearchFilter}
                                    />
                                </div>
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
                            </>
                        )}
                    </div>
                </div>
            )}
            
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

            {/* Fucntions modals  */}
            <ModelSelector
                isOpen={modalModelsOpen}
                onClose={() => setModalModelsOpen(false)}
                selectedModel={selectedModel || undefined}
                anchorElement={modelsRef.current}
            />

            <CreateProjectModal
                isOpen={createProjectOpen}
                onClose={() => setCreateProjectOpen(false)}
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

interface SectionToggleProps {
    label: string
    isOpen: boolean
    onToggle: () => void
}

const SectionToggle = ({ label, isOpen, onToggle }: SectionToggleProps) => (
    <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between rounded-md px-2 py-1 text-sm text-gray-500 hover:text-gray-700 transition"
        aria-expanded={isOpen}
    >
        <span className="tracking-wide">{label}</span>
        <KeyboardArrowDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
    </button>
)