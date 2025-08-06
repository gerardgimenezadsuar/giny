import { BlurOnOutlined } from "@mui/icons-material"
import { useAtom } from 'jotai'
import { useState } from 'react'
import { selectedModelAtom } from '../../stores/models'
import { SuggestionsBtn } from "../buttons/SuggestionsBtn"
import { SendBtn } from "../buttons/SendBtn"

interface InputChatProps {
    variant?: 'default' | 'centered'
    onSendMessage?: (message: string) => void
    disabled?: boolean
}

export const InputChat = ({ variant = 'default', onSendMessage, disabled = false }: InputChatProps) => {

    const [selectedModel] = useAtom(selectedModelAtom)
    const [messageText, setMessageText] = useState('')
    
    const handleSendMessage = () => {
        if (messageText.trim() && onSendMessage && !disabled) {
            onSendMessage(messageText.trim())
            setMessageText('')
        }
    }
    
    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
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
                    onKeyPress={handleKeyPress}
                    placeholder="Escriu la teva pregunta..."
                    className="w-full px-6 py-4 text-sm border border-gray-300 rounded-2xl 
                        shadow-sm placeholder-gray-500 resize-none focus:outline-none
                        disabled:opacity-50 disabled:cursor-not-allowed"
                    rows={variant === 'centered' ? 6 : 3}
                    disabled={disabled}
                />
                
                {/* bottom area */}
                <div className="absolute left-4 bottom-4 flex items-center space-x-4">
                    <div className="bg-gray-100 px-3 py-1 rounded-full">
                        <div className="flex items-center space-x-2">
                            <BlurOnOutlined className="text-gray-500"/>
                            <span className="text-xs text-gray-600">
                                {selectedModel ? selectedModel.name : "Cap model seleccionat"}
                            </span>
                        </div>
                    </div>
                </div>
                
                {/* right icons */}
                <div className="absolute right-6 top-4 flex items-center space-x-3">
                    <SuggestionsBtn />
                    <SendBtn onClick={handleSendMessage} disabled={disabled || !messageText.trim()} />
                </div>
            </div>
        </div>
    )
}
