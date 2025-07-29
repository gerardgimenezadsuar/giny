import { ArrowForwardOutlined, CloseOutlined, ContentCopyOutlined, CopyAllOutlined, TipsAndUpdatesOutlined } from "@mui/icons-material"


export const CloseBtn = ({ onClick }: { onClick: () => void }) => {
    return (
        <CloseOutlined
            className="text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
            onClick={onClick}
        />
    )
}
