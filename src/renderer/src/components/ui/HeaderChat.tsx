
interface HeaderChatProps {
    chatName: string;
    documentPanelOpen: boolean;
    onToggleDocumentPanel: () => void;
}

export const HeaderChat = ({ chatName, documentPanelOpen, onToggleDocumentPanel }: HeaderChatProps) => {
    return (
        <div className="px-6 py-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <h1 className="text-md font-medium text-gray-900">{chatName}</h1>
                </div>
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
