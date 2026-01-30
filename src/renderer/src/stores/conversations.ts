import { atom } from 'jotai'

import { Conversation, ConversationSummary, FunctionCallResult, Message, ModelConfig, RagSearchResult } from '@shared/types'
import { DEFAULT_RAG_TOP_K, MAX_RAG_TOP_K, MIN_RAG_TOP_K, MODEL_DEFAULTS, MODEL_SETTINGS } from '@shared/constants'

import { selectedModelAtom, generateResponseAtom, streamingResponseAtom } from '@/stores/models'
import { projectsIndexAtom } from '@/stores/projects'
import { ragEnabledAtom, docPanelActiveTabAtom, docPanelOpenAtom } from '@/stores/app'
import { selectedCitationAtom } from '@/stores/rag'
import { pushAgentStepAtom, clearAgentStepsAtom } from '@/stores/toolActivity'
import { notify } from '@/hooks/useNotification'
import { buildInitialToolPrompt, buildNaturalResponsePrompt, buildToolDecisionResponseFormat, buildToolResultResponsePrompt, resolveAssistantAction } from '@/lib/toolRunner'


const isContextLimitError = (error: any): boolean => {
    const message = (error?.message || '').toString().toLowerCase()
    return error?.code === 'context_limit' ||
        message.includes('context_limit') ||
        message.includes('kv slot') ||
        message.includes('context window')
}

const approximateTokens = (text: string): number =>
    Math.max(1, Math.ceil((text || '').length / 4))

const capRagResultsToBudget = (results: RagSearchResult[]): RagSearchResult[] => {
    const targetBudget = Math.max(
        512,
        Math.floor(((MODEL_SETTINGS as any)?.contextSize || 4096) * 0.6)
    )
    const selected: RagSearchResult[] = []
    let used = 0
    for (const r of results) {
        const cost = approximateTokens(r.content)
        if (selected.length > 0 && used + cost > targetBudget) {
            break
        }
        selected.push(r)
        used += cost
        if (used >= targetBudget) {
            break
        }
    }
    return selected
}

const TOOL_STATUS_MESSAGES: Record<string, string> = {
    save_word_file: 'Creant document Word a l’escriptori...',
    list_directory_files: 'Inspeccionant el contingut de la carpeta indicada...',
    fetch_url: 'Consultant la pàgina web indicada...'
}

const URL_REGEX = /(\bhttps?:\/\/\S+|\bwww\.\S+)/i
const PATH_REGEX = /(^|\s)(~\/|\/|[A-Za-z]:\\)/i

const shouldAttemptToolDecision = (message: string): boolean => {
    const text = message || ''
    if (URL_REGEX.test(text)) return true
    if (/\b(docx|word document|word file|\.docx|save.*docx|save.*word|export.*docx|export.*word|create.*docx|create.*word)\b/i.test(text)) {
        return true
    }
    const mentionsFiles = /\b(list|show|display|what|which)\b.*\b(files|folders|directory|contents)\b/i.test(text)
    if (mentionsFiles && PATH_REGEX.test(text)) return true
    return false
}

export const conversationsIndexAtom = atom<ConversationSummary[]>([])
export const currentConversationAtom = atom<Conversation | null>(null)

export const isLoadingConversationsAtom = atom<boolean>(false)
export const isLoadingConversationAtom = atom<boolean>(false)
export const isSavingConversationAtom = atom<boolean>(false)

export const hasConversationsAtom = atom(
    (get) => get(conversationsIndexAtom).length > 0
)

export const currentConversationIdAtom = atom(
    (get) => get(currentConversationAtom)?.id || null
)

const getValidConversations = (conversations: ConversationSummary[]) => 
    conversations.filter(conv => conv.messageCount > 0)

export const loadConversationsIndexAtom = atom(
    null,
    async (_get, set) => {
        try {
            set(isLoadingConversationsAtom, true)
            const conversations = await window.conversations.loadIndex()
            const validConversations = getValidConversations(conversations)
            set(conversationsIndexAtom, validConversations)
        } catch (error) {
            console.error('Error loading conversations index:', error)
            set(conversationsIndexAtom, [])
        } finally {
            set(isLoadingConversationsAtom, false)
        }
    }
)

export const createConversationAtom = atom(
    null,
    async (get, set, title: string, modelId: string, projectId?: string) => {
        try {
            set(isSavingConversationAtom, true)
            const newConversation = await (window as any).conversations.create(title, modelId, projectId)
            
            // update conversations index
            const currentIndex = get(conversationsIndexAtom)
            const newSummary: ConversationSummary = {
                id: newConversation.id,
                title: newConversation.title,
                lastMessage: '',
                messageCount: 0,
                modelId: newConversation.modelId,
                createdAt: newConversation.createdAt,
                updatedAt: newConversation.updatedAt,
                isPinned: newConversation.isPinned,
                projectId: newConversation.projectId
            }
        
            set(conversationsIndexAtom, [newSummary, ...currentIndex])
            set(currentConversationAtom, newConversation)
            
            return newConversation
        } catch (error) {
            console.error('Error creating conversation:', error)
            throw error
        } finally {
            set(isSavingConversationAtom, false)
        }
    }
)

export const loadConversationAtom = atom(
    null,
    async (_get, set, id: string) => {
        try {
            set(isLoadingConversationAtom, true)
            const conversation = await window.conversations.load(id)
        
            if (conversation) {
                set(currentConversationAtom, conversation)
            }
        
            return conversation
        } catch (error) {
            console.error('Error loading conversation:', error)
            return null
        } finally {
            set(isLoadingConversationAtom, false)
        }
    }
)

export const saveConversationAtom = atom(
    null,
    async (get, set, conversation: Conversation) => {
        try {
            set(isSavingConversationAtom, true)
            const success = await window.conversations.save(conversation)
        
            if (success) {
                // update current conversation
                const current = get(currentConversationAtom)
                if (current?.id === conversation.id) {
                    set(currentConversationAtom, conversation)
                }
                
                // update conversations index
                const currentIndex = get(conversationsIndexAtom)
                let updatedIndex = currentIndex.map(summary => 
                summary.id === conversation.id 
                    ? {
                        ...summary,
                        title: conversation.title,
                        lastMessage: conversation.messages.length > 0 
                            ? conversation.messages[conversation.messages.length - 1].content 
                            : '',
                        messageCount: conversation.messages.length,
                        updatedAt: conversation.updatedAt
                    }
                    : summary
                )
                // if the conversation is empty, remove it from the index   
                if (conversation.messages.length === 0) {
                    updatedIndex = updatedIndex.filter(summary => summary.id !== conversation.id)
                    // clear currentConversation if it is the same
                    if (current?.id === conversation.id) {
                        set(currentConversationAtom, null)
                    }
                }
                set(conversationsIndexAtom, updatedIndex)
            }
            return success
        } catch (error) {
            console.error('Error saving conversation:', error)
            return false
        } finally {
            set(isSavingConversationAtom, false)
        }
    }
)

export const addMessageToConversationAtom = atom(
    null,
    async (get, set, conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => {
        try {
            set(isSavingConversationAtom, true)
            const updatedConversation = await window.conversations.addMessage(conversationId, message)
        
            if (updatedConversation) {
                // update conversation
                const current = get(currentConversationAtom)
                if (current?.id === conversationId) {
                    set(currentConversationAtom, updatedConversation)
                }
                // update conversations index
                const currentIndex = get(conversationsIndexAtom)
                const updatedIndex = currentIndex.map(summary => 
                summary.id === conversationId 
                    ? {
                        ...summary,
                        lastMessage: message.content,
                        messageCount: updatedConversation.messages.length,
                        updatedAt: updatedConversation.updatedAt
                    }
                    : summary
                )
                set(conversationsIndexAtom, updatedIndex)
            }
            return updatedConversation
        } catch (error) {
            console.error('Error adding message to conversation:', error)
            return null
        } finally {
            set(isSavingConversationAtom, false)
        }
    }
)

export const deleteConversationAtom = atom(
    null,
    async (get, set, id: string) => {
        try {
            const success = await window.conversations.delete(id)

            if (success) {
                // remove from conversations index
                const currentIndex = get(conversationsIndexAtom)
                const updatedIndex = currentIndex.filter(summary => summary.id !== id)
                set(conversationsIndexAtom, updatedIndex)
                
                // clear current conversation if deleted
                const current = get(currentConversationAtom)
                if (current?.id === id) {
                    set(currentConversationAtom, null)
                }
            }
            return success
        } catch (error) {
            console.error('Error deleting conversation:', error)
            return false
        }
    }
)

export const clearCurrentConversationAtom = atom(
    null,
    (_get, set) => {
        set(currentConversationAtom, null)
    }
)

export const renameConversationAtom = atom(
	null,
	async (get, set, id: string, newTitle: string) => {
		try {
			const conversation = await window.conversations.load(id)
			if (!conversation) {
				console.error('Conversation not found for renaming:', id)
				return false
			}

			const updatedConversation = { ...conversation, title: newTitle }
			const success = await window.conversations.save(updatedConversation)

			if (success) {
				const current = get(currentConversationAtom)
				if (current?.id === id) {
					set(currentConversationAtom, updatedConversation)
				}

				const currentIndex = get(conversationsIndexAtom)
				const updatedIndex = currentIndex.map(summary =>
					summary.id === id
						? { ...summary, title: newTitle }
						: summary
				)
				set(conversationsIndexAtom, updatedIndex)
			}
			return success
		} catch (error) {
			console.error('Error renaming conversation:', error)
			return false
		}
	}
)

type ConversationProjectPayload = {
	conversationId: string
	projectId: string | null
}

export const setConversationProjectAtom = atom(
	null,
	async (get, set, payload: ConversationProjectPayload) => {
		const { conversationId, projectId } = payload
		try {
			const conversation = await window.conversations.load(conversationId)
			if (!conversation) {
				console.error('Conversation not found when updating project:', conversationId)
				return false
			}

			const updated = {
				...conversation,
				projectId: projectId || undefined,
				updatedAt: new Date().toISOString(),
			}

			const success = await window.conversations.save(updated)
			if (!success) return false

			const current = get(currentConversationAtom)
			if (current?.id === conversationId) {
				set(currentConversationAtom, updated)
			}

			const currentIndex = get(conversationsIndexAtom)
			const updatedIndex = currentIndex.map(summary =>
				summary.id === conversationId
					? {
						...summary,
						projectId: projectId || undefined,
						updatedAt: updated.updatedAt,
					}
					: summary
			)
			set(conversationsIndexAtom, updatedIndex)

			return true
		} catch (error) {
			console.error('Error updating conversation project:', error)
			return false
		}
	}
)

export const pinConversationAtom = atom(
    null,
    async (get, set, id: string, pin: boolean) => {
        try {
            const conversation = await window.conversations.load(id)
            if (!conversation) {
                console.error('Conversation not found for pinning:', id)
                return false
            }

            const updatedConversation = { ...conversation, isPinned: pin }
            const success = await window.conversations.save(updatedConversation)
            
            if (success) {
                const current = get(currentConversationAtom)
                if (current?.id === id) {
                    set(currentConversationAtom, updatedConversation)
                }
                
                const currentIndex = get(conversationsIndexAtom)
                const updatedIndex = currentIndex.map(summary => 
                    summary.id === id 
                        ? { ...summary, isPinned: pin }
                        : summary
                )
                set(conversationsIndexAtom, updatedIndex)
            }
            return success
        } catch (error) {
            console.error('Error pinning conversation:', error)
            return false
        }
    }
)

type SendMessageOptions = {
    projectId?: string
    onConversationReady?: (conversation: Conversation) => void
}

export const sendUserMessageAtom = atom(
    null,
    async (get, set, messageContent: string, options?: SendMessageOptions) => {
        try {
            let currentConversation = get(currentConversationAtom)
            const selectedModel = get(selectedModelAtom)
            const ragEnabled = get(ragEnabledAtom)

            if (!selectedModel) {
                console.error('No model selected')
                return null
            }
            if (!currentConversation) {
                currentConversation = await set(
                    createConversationAtom,
                    messageContent,
                    selectedModel.id,
                    options?.projectId
                )
            }
            if (!currentConversation) {
                console.error('Failed to create or load conversation')
                return null
            }
            if (options?.onConversationReady) {
                options.onConversationReady(currentConversation)
            }

            const projectsIndex = get(projectsIndexAtom)
            const projectFolders = (() => {
                const projectId = currentConversation.projectId ?? options?.projectId
                if (!projectId) return []
                const project = projectsIndex.find(p => p.id === projectId)
                return project?.folders ?? []
            })()
            
            const userMessage = {
                role: 'user' as const,
                content: messageContent,
                modelId: selectedModel.id
            }
            
            set(clearAgentStepsAtom)

            const updatedConversation = await set(addMessageToConversationAtom, currentConversation.id, userMessage)
            
            if (updatedConversation) {
                try {
                    // optional RAG augmentation
                    let finalPrompt = messageContent
                    let lastRagResults: RagSearchResult[] | null = null
                    if (ragEnabled) {
                        set(pushAgentStepAtom, { type: 'rag', message: 'Cercant context rellevant...', details: { step: 1 } })
                        const available = await window.rag.isAvailable()
                        if (available) {
                            try {
                                let k = DEFAULT_RAG_TOP_K
                                try {
                                    const s = await window.settings.get()
                                    if (s && typeof s.ragTopK === 'number') {
                                        k = Math.max(MIN_RAG_TOP_K, Math.min(MAX_RAG_TOP_K, s.ragTopK))
                                    }
                                } catch (e) {
                                    console.error('Error loading ragTopK from settings:', e)
                                }
                                const foldersForSearch = projectFolders.length > 0 ? projectFolders : undefined
                                const results = await window.rag.search(messageContent, k, foldersForSearch)
                                const cappedResults = capRagResultsToBudget(results)
                                lastRagResults = cappedResults
                                const toBaseName = (p: string) => p.split(/[\\\/]/).pop() || p
                                set(pushAgentStepAtom, { type: 'rag', message: `S'han trobat ${cappedResults.length} fragments`, details: { step: 2, chunksUsed: cappedResults.length, totalFound: results.length, functionNames: cappedResults.map((r: any) => r.filePath), fileInfos: cappedResults.map((r: any) => ({ name: toBaseName(r.filePath), weight: r.similarity, chunkIndex: r.chunkIndex, snippet: (r.content || '').slice(0, 160), content: r.content, index: `${r.filePath}#${r.chunkIndex}` })) } })
                                if (cappedResults.length > 0) {
                                    // construir bloc context pel prompt
                                    const contextPieces = cappedResults.map((r, i) => `[#${i+1}] ${r.filePath} (${r.similarity.toFixed(2)}):\n${r.content}`).join('\n\n')
                                    finalPrompt = `
                                        Utilitza el context següent si és rellevant per respondre. Si no és rellevant, ignora\'l.\n\n${contextPieces}\n\n
                                        Pregunta: ${messageContent}\n\n
                                        Si la resposta inclou una taula, assegura-te que es dona en format Markdown.
                                    `
                                    set(pushAgentStepAtom, { type: 'processing', message: 'Afegint context al prompt', details: { step: 3 } })
                                }
                            } catch (e) {
                                set(pushAgentStepAtom, { type: 'processing', message: 'Error cercant context, continuant sense RAG', details: { step: 2 } })
                            }
                        } else {
                            set(pushAgentStepAtom, { type: 'processing', message: 'RAG no disponible', details: { step: 1 } })
                        }
                    }

                    let finalResponseText = ''
                    let toolsUsed: string[] | undefined
                    const shouldUseTools = shouldAttemptToolDecision(messageContent)

                    if (shouldUseTools) {
                        const initialPrompt = buildInitialToolPrompt(finalPrompt)
                        const decisionConfig: ModelConfig = {
                            ...MODEL_DEFAULTS,
                            temperature: 0,
                            maxTokens: 256
                        }
                        const decisionResponse = await set(generateResponseAtom, selectedModel.id, initialPrompt, decisionConfig, {
                            disableStreaming: true,
                            responseFormat: buildToolDecisionResponseFormat()
                        })
                        const decision = resolveAssistantAction(decisionResponse)

                        if (decision.type === 'tool_call') {
                            toolsUsed = [decision.tool]

                            const startMessage = TOOL_STATUS_MESSAGES[decision.tool] || `Executant la tool "${decision.tool}"...`

                            set(pushAgentStepAtom, { 
                                type: 'function_call', 
                                message: startMessage, 
                                details: { functionName: decision.tool } 
                            })
                            console.log('[ToolRunner] Executing tool', decision.tool, decision.arguments)

                            let toolResult: FunctionCallResult
                            try {
                                const execution = await window.tools.execute(decision.tool, decision.arguments)
                                toolResult = execution ?? { success: false, error: 'Tool returned no result' }
                            } catch (toolError: any) {
                                console.error('Tool execution error:', toolError)
                                toolResult = {
                                    success: false,
                                    error: toolError?.message || 'Unknown tool execution error'
                                }
                            }

                            const followUpPrompt = buildToolResultResponsePrompt(finalPrompt, decision, toolResult)
                            const followUpResponse = await set(generateResponseAtom, selectedModel.id, followUpPrompt)
                            finalResponseText = followUpResponse.text
                        } else {
                            const naturalPrompt = buildNaturalResponsePrompt(finalPrompt)
                            const streamedResponse = await set(generateResponseAtom, selectedModel.id, naturalPrompt)
                            finalResponseText = streamedResponse.text
                        }
                    } else {
                        const naturalPrompt = buildNaturalResponsePrompt(finalPrompt)
                        const streamedResponse = await set(generateResponseAtom, selectedModel.id, naturalPrompt)
                        finalResponseText = streamedResponse.text
                    }

                    const contextForUI = lastRagResults && Array.isArray(lastRagResults) ? {
                        files: lastRagResults.map((r: any) => ({ name: (r.filePath.split(/[\\\/]/).pop() || r.filePath), weight: r.similarity, chunkIndex: r.chunkIndex, snippet: (r.content || '').slice(0, 160), content: r.content, index: `${r.filePath}#${r.chunkIndex}` })),
                        chunksUsed: lastRagResults.length,
                    } : null

                    const assistantMessage = {
                        role: 'assistant' as const,
                        content: finalResponseText,
                        modelId: selectedModel.id,
                        context: contextForUI
                            ? { ...contextForUI, toolsUsed }
                            : toolsUsed
                                ? { files: [], toolsUsed }
                                : undefined
                    }
                    
                    await set(addMessageToConversationAtom, currentConversation.id, assistantMessage)
                    set(streamingResponseAtom, null)

                    try {
                        await notify('Resposta rebuda', 'Has rebut una resposta del model')
                    } catch {
                        // ignore
                    }

                    // auto open docPanel after response
                    if (lastRagResults && Array.isArray(lastRagResults) && lastRagResults.length > 0) {
                        const first = lastRagResults[0] as any
                        const name = (first.filePath.split(/[\\\/]/).pop() || first.filePath) as string
                        set(selectedCitationAtom, { content: first.content, name, chunkIndex: first.chunkIndex, similarity: first.similarity, index: `${first.filePath}#${first.chunkIndex}` })
                        set(docPanelActiveTabAtom, 1)
                        set(docPanelOpenAtom, true)
                    }
                } catch (error) {
                    console.error('Error generating AI response:', error)
                    set(streamingResponseAtom, null)
                    const contextLimit = isContextLimitError(error)
                    const fallbackMessage = {
                        role: 'assistant' as const,
                        content: contextLimit
                            ? 'La conversa és molt llarga i el model ha hagut de reiniciar el context. Prova de començar una conversa nova o resumeix el que necessites i envia-ho de nou.'
                            : 'Ho sento, hi ha hagut un error generant la resposta. Si us plau, torna-ho a provar.',
                        modelId: selectedModel.id
                    }
                    
                    await set(addMessageToConversationAtom, currentConversation.id, fallbackMessage)
                }
            }
            return updatedConversation
        } catch (error) {
            console.error('Error sending user message:', error)
            return null
        }
    }
) 
