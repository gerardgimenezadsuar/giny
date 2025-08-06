import { ArrowForwardOutlined } from "@mui/icons-material"

interface SendBtnProps {
    onClick?: () => void
    disabled?: boolean
}

export const SendBtn = ({ onClick, disabled = false }: SendBtnProps) => {
    return (
        <ArrowForwardOutlined 
            className={`transition-colors cursor-pointer ${
                disabled 
                    ? 'text-gray-300 cursor-not-allowed' 
                    : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={disabled ? undefined : onClick}
        />
    )
}
