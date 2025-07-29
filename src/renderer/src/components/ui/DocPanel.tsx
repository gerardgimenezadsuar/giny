interface DocPanelProps {
    onClose: () => void;
}

export const DocPanel = ({ onClose }: DocPanelProps) => {
    return (
        <div className="w-1/3 bg-white border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-800">Document</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        ✕
                    </button>
                </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto">
                <div className="text-gray-500 text-center py-8">
                    <p>Aquí es mostrarà el contingut del document</p>
                </div>
            </div>
        </div>
    )
}
