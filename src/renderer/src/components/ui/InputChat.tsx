import { BlurOnOutlined } from "@mui/icons-material"
import { useAtom } from 'jotai'
import { useState } from 'react'
import { selectedModelAtom, isLoadingModelAtom, loadedModelsAtom } from '../../stores/models'
import { SuggestionsBtn } from "../buttons/SuggestionsBtn"
import { SendBtn } from "../buttons/SendBtn"
import { getEstimatedLoadTime } from "@renderer/func"
import { sendUserMessageAtom } from "@renderer/stores/conversations"

interface InputChatProps {
    variant?: 'default' | 'centered'
}

export const InputChat = ({ variant = 'default' }: InputChatProps) => {

    const [selectedModel] = useAtom(selectedModelAtom)
    const [isLoadingModel] = useAtom(isLoadingModelAtom)
    const [loadedModels] = useAtom(loadedModelsAtom)
    const [, sendUserMessage] = useAtom(sendUserMessageAtom)
    const [messageText, setMessageText] = useState('')
    
    const isModelReady = selectedModel && loadedModels.includes(selectedModel.id)
    const getPlaceholder = () => {
        if (!selectedModel) return "Selecciona un model per començar..."
        if (isLoadingModel) return "Carregant model..."
        return "Escriu la teva pregunta..."
    }
    
    const isInputDisabled = !isModelReady
    
    const handleSendMessage = () => {
        if (messageText.trim() && isModelReady) {
            sendUserMessage(messageText.trim())
            setMessageText('')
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
                    className={`w-full px-6 py-4 text-sm border rounded-2xl 
                        shadow-sm resize-none focus:outline-none transition-all duration-200
                        ${isInputDisabled 
                            ? 'border-gray-200 bg-gray-50 text-gray-400' 
                            : 'border-gray-300 placeholder-gray-500'
                        }`}
                    rows={variant === 'centered' ? 6 : 3}
                    disabled={isInputDisabled}
                />
                
                {/* bottom area */}
                <div className="absolute left-4 bottom-4 flex items-center space-x-4">
                    <div className="bg-gray-100 px-3 py-1 rounded-full relative overflow-hidden">
                        <div className="flex items-center space-x-2">
                            <BlurOnOutlined className="text-gray-500"/>
                            <span className="text-xs text-gray-600">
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
                </div>
                
                {/* right icons */}
                <div className="absolute right-6 top-4 flex items-center space-x-3">
                    <SuggestionsBtn />
                    <SendBtn onClick={handleSendMessage} disabled={!messageText.trim() || !isModelReady} />
                </div>
            </div>
        </div>
    )
}
