import { useAtomValue } from 'jotai'
import { currentConversationAtom } from '../../stores/conversations'
import { InputChat } from './InputChat'
import { MessageBubble } from './MessageBubble'
import { useLayoutEffect, useRef } from 'react'


export const ConversationArea = () => {

    const currentConversation = useAtomValue(currentConversationAtom)
    const scrollContainerRef = useRef<HTMLDivElement>(null)

    // handle auto scroll to bottom
    useLayoutEffect(() => {
        const el = scrollContainerRef.current
        if (!el) return

        const messages = currentConversation?.messages
        if (!messages || messages.length === 0) return

        const lastMessage = messages[messages.length - 1]
        if (lastMessage.role !== 'assistant') return

        el.scrollTop = el.scrollHeight
    }, [currentConversation?.messages?.length])

    if (!currentConversation) {
        return (
            <div className="flex-1 flex flex-col justify-center items-center px-6 py-4">
                <div className="max-w-2xl w-full">
                    <div className="text-center mb-4">
                        <span className="text-3xl font-semibold text-gray-800">
                            Benvingut a Admin XAT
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
                    {currentConversation.messages.map((message) => (
                        <MessageBubble key={message.id} message={message} />
                    ))}
                </div>
            </div>
        </div>
    )
}
