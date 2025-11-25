import { useMemo, useState } from 'react'
import { useAtom, useAtomValue } from 'jotai'

import { BlurOnOutlined, Storage, WorkspacesOutlined } from "@mui/icons-material"
import { getEstimatedLoadTime } from "@/func"
import { selectedModelAtom, isLoadingModelAtom, loadedModelsAtom } from '@/stores/models'
import { ragEnabledAtom } from '@/stores/app'
import { projectsIndexAtom } from '@/stores/projects'
import { currentConversationAtom, sendUserMessageAtom, clearCurrentConversationAtom } from "@/stores/conversations"

import { SendButton } from '@/components/buttons/SendButton'


interface InputChatProps {
    variant?: 'default' | 'centered'
    placeholder?: string
    projectId?: string
    onSendConversation?: (conversation: any | null) => void
}

export const InputChat = ({ 
    variant = 'default', 
    placeholder, 
    projectId, 
    onSendConversation 
}: InputChatProps) => {

    const [selectedModel] = useAtom(selectedModelAtom)
    const [isLoadingModel] = useAtom(isLoadingModelAtom)
    const [loadedModels] = useAtom(loadedModelsAtom)
    const [, sendUserMessage] = useAtom(sendUserMessageAtom)
    const [enableRag, setEnableRag] = useAtom(ragEnabledAtom)
    const currentConversation = useAtomValue(currentConversationAtom)
    const [, clearCurrentConversation] = useAtom(clearCurrentConversationAtom)
    const projectsIndex = useAtomValue(projectsIndexAtom)

    const [messageText, setMessageText] = useState('')
    
    const isModelReady = selectedModel && loadedModels.includes(selectedModel.id)
    const isInputDisabled = !isModelReady

    // show if the chat is related to a project
    const projectContextId = projectId || currentConversation?.projectId || null
    const projectContextLabel = useMemo(() => {
        if (!projectContextId) return null
        const project = projectsIndex.find((p) => p.id === projectContextId)
        return project?.name || projectContextId
    }, [projectContextId, projectsIndex])
    
    const getPlaceholder = () => {
        if (!selectedModel) return "Selecciona un model per començar..."
        if (isLoadingModel) return "Carregant model..."
        return placeholder || "Escriu la teva pregunta..."
    }
    
    const handleSendMessage = async () => {
        const trimmedMessage = messageText.trim()
        if (trimmedMessage && isModelReady) {
            let conversationHandled = false
            if (projectId) {
                clearCurrentConversation()
            }
            setMessageText('')
            const updatedConversation = await sendUserMessage(trimmedMessage, {
                projectId,
                onConversationReady: (conversation) => {
                    conversationHandled = true
                    if (onSendConversation) {
                        onSendConversation(conversation)
                    }
                }
            })
            if (!conversationHandled && onSendConversation && updatedConversation) {
                onSendConversation(updatedConversation)
            }
        }
    }
    
    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey && isModelReady) {
            e.preventDefault()
            handleSendMessage()
        }
    }
    
    return (
        <div className="p-6">
            <div className="max-w-3xl mx-auto relative">
                <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={getPlaceholder()}
                    className={`w-full px-6 py-4 border rounded-2xl 
                        shadow-sm resize-none focus:outline-none transition-all duration-200
                        ${isInputDisabled 
                            ? 'border-gray-200 bg-gray-50 text-gray-400' 
                            : 'border-gray-300 placeholder-gray-500'
                        }`}
                    rows={variant === 'centered' ? 6 : 3}
                    disabled={isInputDisabled}
                />
                
                {/* bottom area */}
                <div className="absolute left-4 right-4 bottom-4 flex items-center">
                    <div className="flex items-center space-x-4">
                        <div className="bg-gray-100 px-3 py-1 rounded-full relative overflow-hidden">
                            <div className="flex items-center space-x-2">
                                <BlurOnOutlined className="text-gray-500"/>
                                <span className="text-sm text-gray-600">
                                    {selectedModel ? selectedModel.name : "Cap model seleccionat"}
                                </span>
                            </div>
                            
                            {isLoadingModel && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-200">
                                    <div 
                                        className="h-full bg-blue-500"
                                        style={{
                                            animation: `progress ${getEstimatedLoadTime(selectedModel)}s ease-out forwards`
                                        }}
                                    ></div>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={async () => {
                                setEnableRag(v => !v)
                                try {
                                    await window.settings.update({ ragContextEnabled: !enableRag })
                                } catch (e) {
                                    console.error('Error persisting ragContextEnabled:', e)
                                }
                            }}
                            aria-pressed={enableRag}
                            title="Toggle context from indexed documents"
                            className={`rounded-full flex items-center px-2 py-1 transition-all duration-150 ${
                                enableRag
                                    ? 'bg-blue-50 border border-blue-200 text-blue-700'
                                    : 'bg-transparent border border-transparent text-gray-400 hover:bg-gray-100'
                            }`}
                        >
                            <Storage fontSize="small" className={enableRag ? 'text-blue-600' : 'text-gray-400'} />
                            {enableRag && (
                                <span className="text-sm mx-2">{projectContextLabel ? 'Context del projecte' : 'Context'}</span>
                            )}
                        </button>
                    </div>

                    {projectContextLabel && (
                        <div className="ml-auto px-3 py-1 rounded-full flex items-center space-x-2 border border-gray-200 max-w-xs" title={projectContextLabel}>
                            <WorkspacesOutlined className="text-gray-500" fontSize="small" />
                            <span className="text-sm text-gray-700 truncate">{projectContextLabel}</span>
                        </div>
                    )}
                </div>
                
                {/* right icons */}
                <div className="absolute right-6 top-4 flex items-center space-x-3">
                    <SendButton onClick={handleSendMessage} disabled={!messageText.trim() || !isModelReady} />
                </div>
            </div>
        </div>
    )
}
