import { BlurOnOutlined, Person } from '@mui/icons-material'
import React from 'react'
import { ToolHistory } from './ToolHistory'
import { Message } from '@shared/types'
import { MarkdownResponse, containsMarkdown } from './MarkdownResponse'


interface MessageBubbleProps {
    message: Message
    isLastAssistant?: boolean
    showToolHistory?: boolean
}

export const MessageBubble = React.memo(({ message, isLastAssistant = false, showToolHistory = false }: MessageBubbleProps) => {

    const isUser = message.role === 'user'

    if (!message.content || message.content.trim() === '') {
        return null
    }

    const isAssistant = message.role === 'assistant'
    if (!isUser && !isAssistant) return null
    
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'mr-11'}`}>
                {/* avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isUser 
                        ? 'bg-blue-700 text-white' 
                        : 'text-gray-600'
                }`}>
                    {isUser ? (
                        <Person className="w-4 h-4" />
                    ) : (
                        <BlurOnOutlined className="w-4 h-4" />
                    )}
                </div>
                
                {/* message content */}
                <div className={`text-sm leading-relaxed ${
                    isUser 
                        ? 'px-4 py-3 rounded-2xl bg-blue-700 text-white' 
                        : 'text-gray-800'
                }`}>
                    {isAssistant && containsMarkdown(message.content) ? (
                        <MarkdownResponse content={message.content} variant={isUser ? 'user' : 'assistant'} />
                    ) : (
                        <p className="whitespace-pre-wrap">
                            {message.content}
                        </p>
                    )}
                    {isAssistant && isLastAssistant && showToolHistory && (
                        <div className="mt-2 rounded-xl border border-gray-200 bg-gray-50 p-2">
                            <ToolHistory collapsible />
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
})