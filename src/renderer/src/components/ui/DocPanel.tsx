import { CloseOutlined } from "@mui/icons-material";
import { CopyBtn } from "../buttons/CopyBtn";
import { CloseBtn } from "../buttons/CloseBtn";
import { FileBtn } from "../buttons/FileBtn";

interface DocPanelProps {
    onClose: () => void;
}

export const DocPanel = ({ onClose }: DocPanelProps) => {
    return (
        <div className="w-1/3 border-l border-gray-200 flex flex-col bg-white">
            <div className="p-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <FileBtn />
                    <div className="flex items-center gap-2">
                        <CopyBtn />
                        <CloseBtn onClick={onClose} />
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col pb-8">
                {/* document information header */}
                <div className="px-6 pt-2 pb-4 flex-shrink-0">
                    <span className="text-md font-semibold text-blue-600 mb-3 leading-tight line-clamp-2">
                        Títol de la secció seleccionada del document.
                    </span>
                    
                    <div className="flex items-center gap-6 text-sm text-gray-600">
                        <span className="text-xs">21 de juliol del 2024</span>
                    </div>
                </div>

                {/* embedded document content */}
                <div className="flex-1 overflow-y-auto text-sm px-8">
                    <div className="leading-relaxed text-justify">
                        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Accusantium, magni! Temporibus nesciunt reprehenderit necessitatibus et quis sapiente adipisci ab nostrum quae eveniet. Repellat, similique assumenda? In aspernatur quae porro libero!</p>
                        <br />
                        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Accusantium, magni! Temporibus nesciunt reprehenderit necessitatibus et quis sapiente adipisci ab nostrum quae eveniet. Repellat, similique assumenda? In aspernatur quae porro libero!</p>
                        <br />
                        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Accusantium, magni! Temporibus nesciunt reprehenderit necessitatibus et quis sapiente adipisci ab nostrum quae eveniet. Repellat, similique assumenda? In aspernatur quae porro libero!</p>
                        <br />
                        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Accusantium, magni! Temporibus nesciunt reprehenderit necessitatibus et quis sapiente adipisci ab nostrum quae eveniet. Repellat, similique assumenda? In aspernatur quae porro libero!</p>
                        <br />
                        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Accusantium, magni! Temporibus nesciunt reprehenderit necessitatibus et quis sapiente adipisci ab nostrum quae eveniet. Repellat, similique assumenda? In aspernatur quae porro libero!</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
