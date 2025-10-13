import { useLayoutEffect, useMemo, useRef } from 'react'
import { useAtomValue } from 'jotai'

import { BlurOnOutlined } from '@mui/icons-material'

import { currentConversationAtom } from '../../stores/conversations'
import { isGeneratingAtom } from '../../stores/models'
import { InputChat } from './InputChat'
import { MessageBubble } from './MessageBubble'
import { AssistantActivityBubble } from './AssistantActivityBubble'
import { AgentStepsMessage } from './AgentStepsMessage'
import { agentStepsAtom } from '@renderer/stores/toolActivity'
import { ragEnabledAtom } from '@renderer/stores/app'


export const ConversationArea = () => {

    const currentConversation = useAtomValue(currentConversationAtom)
    const isGenerating = useAtomValue(isGeneratingAtom)
    const agentSteps = useAtomValue(agentStepsAtom)
    const ragEnabled = useAtomValue(ragEnabledAtom)
    const scrollContainerRef = useRef<HTMLDivElement>(null)

    const displayMessages = useMemo(() => {
        const all = currentConversation?.messages ?? []
        return all.filter(m => m.role === 'user' || m.role === 'assistant')
    }, [currentConversation?.messages])

    // handle auto scroll
    useLayoutEffect(() => {
        const el = scrollContainerRef.current
        if (!el) return
        el.scrollTop = el.scrollHeight
    }, [currentConversation?.id, displayMessages.length, isGenerating])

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
                    {displayMessages.map((message) => (
                        <MessageBubble key={message.id} message={message} />
                    ))}

                    {isGenerating && (
                        <div className="flex justify-start">
                            <div className="max-w-[75%] flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-200 text-gray-600">
                                    <BlurOnOutlined className="w-4 h-4" />
                                </div>
                                <div className="text-gray-800">
                                    <AssistantActivityBubble />
                                    {ragEnabled && (
                                        <AgentStepsMessage steps={agentSteps} isProcessing={true} />
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
