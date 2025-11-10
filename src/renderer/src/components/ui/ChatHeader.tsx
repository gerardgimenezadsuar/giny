import { useAtomValue } from 'jotai'
import { currentConversationAtom } from "@renderer/stores/conversations";
import { VerticalSplit, ViewArray } from '@mui/icons-material';


interface HeaderChatProps {
    documentPanelOpen: boolean;
    onToggleDocumentPanel: () => void;
}

export const ChatHeader = ({ documentPanelOpen, onToggleDocumentPanel }: HeaderChatProps) => {

    const currentConversation = useAtomValue(currentConversationAtom)

    return (
        <div className="px-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <h1 className="text-md font-medium text-gray-900">{currentConversation?.title}</h1>
                </div>
                <div className="flex items-center space-x-2">
                    <button
                        onClick={onToggleDocumentPanel}
                        className="font-medium text-gray-500 hover:text-gray-700 transition-all duration-200"
                    >
                        <span>{documentPanelOpen ? <ViewArray/> : <VerticalSplit/>}</span>
                    </button>
                </div>
            </div>
        </div>
    )
}
