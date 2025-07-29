
interface HeaderChatProps {
    chatName: string;
    documentPanelOpen: boolean;
    onToggleDocumentPanel: () => void;
}

export const HeaderChat = ({ chatName, documentPanelOpen, onToggleDocumentPanel }: HeaderChatProps) => {
    return (
        <div className="bg-white border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-semibold text-gray-800">{chatName}</h1>
                <button
                    onClick={onToggleDocumentPanel}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                    {documentPanelOpen ? 'Ocultar Document' : 'Mostrar Document'}
                </button>
            </div>
        </div>
    )
}
