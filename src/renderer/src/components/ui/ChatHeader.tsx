import { useAtomValue } from 'jotai'
import { currentConversationAtom } from "@renderer/stores/conversations";

interface HeaderChatProps {
    documentPanelOpen: boolean;
    onToggleDocumentPanel: () => void;
}

export const ChatHeader = ({ documentPanelOpen, onToggleDocumentPanel }: HeaderChatProps) => {

    const currentConversation = useAtomValue(currentConversationAtom)

    return (
        <div className="px-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <h1 
                        className="text-md font-medium text-gray-900 truncate max-w-xs lg:max-w-md xl:max-w-lg"
                        title={currentConversation?.title}
                    >
                        {currentConversation?.title}
                    </h1>
                </div>
                <button
                    className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 flex items-center space-x-2"
                    title="RAG Settings"
                >
                        <span>RAG</span>
                </button>
                <button
                    onClick={onToggleDocumentPanel}
                    className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 hover:text-gray-700 transition-all duration-200 flex items-center space-x-2"
                >
                    <span>{documentPanelOpen ? 'Ocultar Doc' : 'Mostrar Doc'}</span>
                </button>
            </div>
        </div>
    )
}
