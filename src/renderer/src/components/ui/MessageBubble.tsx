import { BlurOnOutlined, Person } from '@mui/icons-material'
import { Message } from '@shared/types'
import { ToolHistory } from './ToolHistory'


interface MessageBubbleProps {
    message: Message
    isLastAssistant?: boolean
    showToolHistory?: boolean
}

export const MessageBubble = ({ message, isLastAssistant = false, showToolHistory = false }: MessageBubbleProps) => {

    const isUser = message.role === 'user'
    const isAssistant = message.role === 'assistant'

    if (!isUser && !isAssistant) return null
    
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'mr-11'}`}>
                {/* avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isUser 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-200 text-gray-600'
                }`}>
                    {isUser ? (
                        <Person className="w-4 h-4" />
                    ) : (
                        <BlurOnOutlined className="w-4 h-4" />
                    )}
                </div>
                
                {/* message content */}
                <div className={`px-4 py-3 rounded-2xl ${
                    isUser 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-100 text-gray-800'
                }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                    </p>
                    {isAssistant && isLastAssistant && showToolHistory && (
                        <div className="mt-2 rounded-xl border border-gray-200 bg-gray-50 p-2">
                            <ToolHistory collapsible />
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
} 