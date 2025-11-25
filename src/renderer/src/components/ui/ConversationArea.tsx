import { useLayoutEffect, useMemo, useRef } from 'react'
import { useAtomValue } from 'jotai'

import { BlurOnOutlined } from '@mui/icons-material'
import { currentConversationAtom } from '@/stores/conversations'
import { isGeneratingAtom, streamingResponseAtom } from '@/stores/models'

import { InputChat } from '@/components/ui/InputChat'
import { MessageBubble } from '@/components/ui/MessageBubble'
import { AssistantActivityBubble } from '@/components/ui/AssistantActivityBubble'


export const ConversationArea = () => {

    const currentConversation = useAtomValue(currentConversationAtom)
    const isGenerating = useAtomValue(isGeneratingAtom)
    const streamingResponse = useAtomValue(streamingResponseAtom)
    
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const waitingForAnswer = !!(streamingResponse && (!streamingResponse.text || streamingResponse.text.trim() === ''))

    const displayMessages = useMemo(() => {
        const all = currentConversation?.messages ?? []
        return all.filter(m => m.role === 'user' || m.role === 'assistant')
    }, [currentConversation?.messages])

    // handle auto scroll
    useLayoutEffect(() => {
        const el = scrollContainerRef.current
        if (!el) return
        el.scrollTop = el.scrollHeight
    }, [currentConversation?.id, displayMessages.length, isGenerating, streamingResponse?.text])

    if (!currentConversation) {
        return (
            <div className="flex-1 flex flex-col justify-center items-center px-6 py-4">
                <div className="max-w-2xl w-full">
                    <div className="text-center mb-4">
                        <span className="text-3xl font-semibold text-gray-800">
                            En què et puc ajudar?
                        </span>
                    </div>
                    <InputChat variant="centered" />
                </div>
            </div>
        )
    }

    return (
        <div className="flex-1 px-6 py-4 overflow-y-auto" ref={scrollContainerRef}>
            <div className="max-w-4xl mx-auto">
                <div className="space-y-6">
                    {displayMessages.map((message, idx) => (
                        <MessageBubble key={message.id} message={message} isLastAssistant={idx === displayMessages.length - 1 && message.role === 'assistant'} />
                    ))}

                    {waitingForAnswer ? (
                        <div className="flex justify-start">
                            <div className="max-w-[75%] flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-gray-600">
                                    <BlurOnOutlined className="w-4 h-4" />
                                </div>
                                <div className="text-gray-800">
                                    <AssistantActivityBubble waitingForAnswer />
                                </div>
                            </div>
                        </div>
                    ) : streamingResponse ? (
                        <MessageBubble 
                            message={{
                                id: `stream-${streamingResponse.requestId}`,
                                role: 'assistant',
                                content: streamingResponse.text || '...',
                                timestamp: new Date().toISOString()
                            }}
                            isLastAssistant
                        />
                    ) : isGenerating && (
                        <div className="flex justify-start">
                            <div className="max-w-[75%] flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-gray-600">
                                    <BlurOnOutlined className="w-4 h-4" />
                                </div>
                                <div className="text-gray-800">
                                    <AssistantActivityBubble />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
