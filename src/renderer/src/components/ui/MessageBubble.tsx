import { BlurOnOutlined, Person } from '@mui/icons-material'


interface MessageBubbleProps {
    message: {
        id: string
        role: 'user' | 'assistant'
        content: string
    }
}

export const MessageBubble = ({ message }: MessageBubbleProps) => {

    const isUser = message.role === 'user'
    
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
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
                </div>
            </div>
        </div>
    )
} 