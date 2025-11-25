import { useCallback, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { MoreHoriz } from '@mui/icons-material'
import { useAtom, useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import type { ConversationSummary } from '@shared/types'
import { conversationsIndexAtom, loadConversationAtom } from '@renderer/stores/conversations'
import { mainViewAtom } from '@renderer/stores/app'
import { ChatOptionsModal } from '@renderer/components/modals'


interface ProjectConversationsProps {
  projectId: string
}

interface FormattedConversation {
  summary: ConversationSummary
  lastUpdateLabel: string
}

export const ProjectConversations = ({ projectId }: ProjectConversationsProps) => {

  const [conversationsIndex] = useAtom(conversationsIndexAtom)
  const [, loadConversation] = useAtom(loadConversationAtom)
  const [, setMainView] = useAtom(mainViewAtom)

  const [chatOptionsOpen, setChatOptionsOpen] = useState(false)
  const [conversationForOptions, setConversationForOptions] = useState<ConversationSummary | null>(null)
  const [optionsAnchorEl, setOptionsAnchorEl] = useState<HTMLElement | null>(null)

  const projectConversations = useMemo(
    () => conversationsIndex.filter(c => c.projectId === projectId),
    [conversationsIndex, projectId]
  )

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat('ca-ES', { day: '2-digit', month: '2-digit' }),
    []
  )

  const formatConversationDate = useCallback((value?: string) => {
    if (!value) return ''
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return ''
    return dateFormatter.format(parsed).replace('.', '')
  }, [dateFormatter])

  const formattedConversations: FormattedConversation[] = useMemo(() => (
    projectConversations.map(conv => ({
      summary: conv,
      lastUpdateLabel: formatConversationDate(conv.updatedAt),
    }))
  ), [formatConversationDate, projectConversations])

  const handleOpenChatOptions = useCallback(
    (conversation: ConversationSummary, event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      setConversationForOptions(conversation)
      setOptionsAnchorEl(event.currentTarget)
      setChatOptionsOpen(true)
    },
    []
  )

  const handleCloseChatOptions = useCallback(() => {
    setChatOptionsOpen(false)
    setConversationForOptions(null)
    setOptionsAnchorEl(null)
  }, [])

  if (formattedConversations.length === 0) {
    return (
      <section>
        <div className="px-2 py-2">
          <p className="text-sm text-gray-500">
            Cap conversa associada encara.
          </p>
        </div>
      </section>
    )
  }

  return (
    <>
      <section>
        <div className="px-2 py-2">
          <ul className="space-y-1">
            {formattedConversations.map(({ summary, lastUpdateLabel }) => (
              <li
                key={summary.id}
                className="px-3 py-2 rounded-2xl transition-colors group hover:bg-gray-100/70 flex items-start gap-3"
              >
                <button
                  type="button"
                  onClick={async () => {
                    await loadConversation(summary.id)
                    setMainView(MAIN_VIEWS.main as any)
                  }}
                  className="flex-1 text-left min-w-0 overflow-hidden"
                >
                  <span className="font-medium text-gray-800 truncate block">
                    {summary.title}
                  </span>
                  {summary.lastMessage && (
                    <p className="mt-1 text-xs text-gray-500 line-clamp-1">
                      {summary.lastMessage}
                    </p>
                  )}
                </button>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  {lastUpdateLabel && (
                    <span className="text-xs text-gray-400">
                      {lastUpdateLabel}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(event) => handleOpenChatOptions(summary, event)}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors rounded-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label="Opcions de la conversa"
                  >
                    <MoreHoriz fontSize="small" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ChatOptionsModal
        isOpen={chatOptionsOpen}
        onClose={handleCloseChatOptions}
        conversation={conversationForOptions}
        anchorElement={optionsAnchorEl}
      />
    </>
  )
}


