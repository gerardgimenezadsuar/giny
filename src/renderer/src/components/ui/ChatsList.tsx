import { ConversationSummary } from '@shared/types'
import { MoreHoriz } from '@mui/icons-material'
import { useAtomValue } from 'jotai'
import { conversationsIndexAtom } from '@renderer/stores/conversations'
import { mainViewAtom } from '@/stores/app'
import { MAIN_VIEWS } from '@shared/constants'
 


interface ChatListProps {
    isSelected: (conversationId: string) => boolean
    onSelect: (conversationId: string) => void
    onOpenOptions: (conversation: ConversationSummary, event: React.MouseEvent) => void
    searchFilter?: string
}

const SectionHeader = ({ title }: { title: string }) => (
    <div className="px-4 py-1">
        <div className={`border-l-2 border-gray-300 pl-2`}>
            <div className="text-sm text-gray-400 font-medium">
                {title}
            </div>
        </div>
    </div>
)

const ChatItem = ({ 
    conversation, 
    isActive, 
    onSelect, 
    onOpenOptions,
}: {
    conversation: ConversationSummary
    isActive: boolean
    onSelect: (conversationId: string) => void
    onOpenOptions: (conversation: ConversationSummary, event: React.MouseEvent) => void
}) => {
    return (
        <div
            onClick={() => { onSelect(conversation.id) }}
            className={`flex items-center space-x-2 px-4 py-1 hover:bg-gray-200 cursor-pointer transition-colors rounded-lg mx-2 group ${
                isActive ? 'bg-gray-200' : ''
            }`}
        >
            <div className="flex items-center space-x-1 flex-1 min-w-0">
                <span className='text-sm text-gray-700 truncate'>
                    {conversation.title}
                </span>
            </div>
            <button
                onClick={(e) => onOpenOptions(conversation, e)}
                className={`transition-opacity p-0.5 rounded-sm flex-shrink-0 ${
                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
            >
                <MoreHoriz className="w-3 h-3 text-gray-400 hover:text-gray-600" fontSize='small' />
            </button>
        </div>
    )
}

export const ChatList = ({ 
    isSelected, 
    onSelect, 
    onOpenOptions,
    searchFilter = '',
}: ChatListProps) => {

    const conversations = useAtomValue(conversationsIndexAtom)
    const mainView = useAtomValue(mainViewAtom)
    const isChatScreen = mainView === MAIN_VIEWS.main

    const filteredConversations = conversations.filter(conversation =>
        conversation.title.toLowerCase().includes(searchFilter.toLowerCase())
    )
    
    if (filteredConversations.length === 0) {
        return (
            <div className="px-4 py-8 text-center">
                <p className="text-sm text-gray-500">
                    {searchFilter ? 'No s\'han trobat converses' : 'No hi ha converses'}
                </p>
            </div>
        )
    }

    const sortedConversations = filteredConversations.sort((a, b) => {
        // pinned conversations first
        if (a.isPinned && !b.isPinned) return -1
        if (!a.isPinned && b.isPinned) return 1
        // order by updatedAt
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })

    const pinnedConversations = sortedConversations.filter(c => c.isPinned)
    const unpinnedConversations = sortedConversations.filter(c => !c.isPinned)

    return (
        <>
            {pinnedConversations.length > 0 && (
                <>
                    <SectionHeader title="Destacats" />
                    {pinnedConversations.map((conversation) => (
                        <ChatItem
                            key={conversation.id}
                            conversation={conversation}
                            isActive={isChatScreen && isSelected(conversation.id)}
                            onSelect={onSelect}
                            onOpenOptions={onOpenOptions}
                        />
                    ))}
                </>
            )}
            
            {/* space between sections */}
            {pinnedConversations.length > 0 && unpinnedConversations.length > 0 && (
                <div className="mt-2" />
            )}
            
            {unpinnedConversations.length > 0 && (
                <>
                    {pinnedConversations.length > 0 && (
                        <SectionHeader title="Recents" />
                    )}
                    {unpinnedConversations.map((conversation) => (
                        <ChatItem
                            key={conversation.id}
                            conversation={conversation}
                            isActive={isChatScreen && isSelected(conversation.id)}
                            onSelect={onSelect}
                            onOpenOptions={onOpenOptions}
                        />
                    ))}
                </>
            )}
        </>
    )
}
