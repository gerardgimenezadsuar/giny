import { AddCircleOutline, KeyboardArrowLeft, KeyboardArrowRight, KeyboardArrowDown, BlurOnOutlined } from '@mui/icons-material'
import { useAtom, useAtomValue } from 'jotai'
import { currentConversationAtom, conversationsIndexAtom, loadConversationAtom, createConversationAtom } from '../../stores/conversations'
import { selectedModelAtom } from '../../stores/models'
import { InputSearch } from './InputSearc'
import { ModelSelector } from "../modals/ModelSelector"
import { useRef, useState } from 'react'

interface SidebarProps {
    isOpen: boolean
    onToggle: () => void
}

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {
    
    const conversations = useAtomValue(conversationsIndexAtom)
    // const [currentConversation, setCurrentConversation] = useAtom(currentConversationAtom)
    const [selectedModel] = useAtom(selectedModelAtom)
    const [, createConversation] = useAtom(createConversationAtom)
    const [, loadConversation] = useAtom(loadConversationAtom)
    
    const [modalOpen, setModalOpen] = useState(false)
    const buttonRef = useRef<HTMLButtonElement>(null)

    const handleNewConversation = () => {
        if (selectedModel) {
            createConversation("Nova conversa", selectedModel.id)
        }
    }

    return (
        <aside className={`
            h-full bg-gray-100 text-gray-800 transition-all duration-300 ease-in-out border-r border-gray-200
            ${isOpen ? 'w-[250px]' : 'w-[80px]'}
        `}>
            <div className="flex items-center justify-between p-4">
                {isOpen && (
                    <span className="text-lg font-bold pl-2 text-blue-700">Admin XAT</span>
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
                        w-full py-2 px-3 text-sm font-medium transition-colors flex items-center rounded-md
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
            
            <div className="px-4 pb-4">
                {isOpen ? (
                    // TODO: Extreure com a component reutilitzabe de forma més eficient
                    <div className="bg-gray-100 px-3 py-1 rounded-full border border-gray-500 cursor-pointer hover:bg-gray-200 transition-colors">
                        <button 
                            ref={buttonRef}
                            className="flex items-center space-x-2 w-full"
                            onClick={() => setModalOpen(true)}
                        >
                            <BlurOnOutlined className="text-gray-500 w-4 h-4 flex-shrink-0"/>
                            <span className="text-xs text-gray-600 truncate flex-1">
                                {selectedModel ? selectedModel.name : "Seleccionar model"}
                            </span>
                            <KeyboardArrowDown className="text-gray-500 w-3 h-3 flex-shrink-0"/>
                        </button>
                    </div>
                ) : (
                    <div className="flex justify-center">
                        <button 
                            ref={buttonRef}
                            className="p-1 hover:bg-gray-200 rounded-xl transition-colors"
                            onClick={() => setModalOpen(true)}
                        >
                            <BlurOnOutlined className="text-gray-500 w-5 h-5"/>
                        </button>
                    </div>
                )}
            </div>
            
            {isOpen && (
                <>
                <div className="pt-2">
                    <InputSearch/>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <div className="pb-4">
                        {conversations.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                                <p className="text-xs text-gray-500">No hi ha converses</p>
                            </div>
                        ) : (
                            <div>
                                {conversations.map((conversation) => (
                                    <div
                                        key={conversation.id}
                                        onClick={() => loadConversation(conversation.id)}
                                        className="flex items-center space-x-2 px-4 py-2.5 hover:bg-gray-200 cursor-pointer transition-colors rounded-lg mx-2"
                                    >
                                        <span className="text-xs text-gray-700 truncate">{conversation.title}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                </>
            )}
            
            <ModelSelector
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                selectedModel={selectedModel || undefined}
                anchorElement={buttonRef.current}
            />
        </aside>
    )
}