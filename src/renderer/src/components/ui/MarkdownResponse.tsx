import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'


interface MarkdownResponseProps {
    content: string
    variant?: 'assistant' | 'user'
}

export const containsMarkdown = (text: string): boolean => {
    if (!text) return false
    // detect code blocks
    if (/```/.test(text)) return true
    // detect headings
    if (/^#{1,6}\s/m.test(text)) return true
    // detect links
    if (/\[[^\]]+\]\([^\)]+\)/.test(text)) return true
    // detect tables
    if (/^\|.*\|/m.test(text)) return true
    // detect lists
    const listItems = (text.match(/^(?:\s*[-*+]\s+|\s*\d+\.\s+)/gm) || []).length
    return listItems >= 2
}

export const MarkdownResponse: React.FC<MarkdownResponseProps> = ({ content, variant = 'assistant' }) => {
    const proseBase = 'prose prose-sm max-w-none'
    const proseTheme = variant === 'user' ? 'prose-invert' : 'prose-zinc'
    const proseTweaks = [
        '[&_:where(p,ul,ol)]:my-2',
        'prose-li:my-0.5',
    ].join(' ')

    return (
        <div className={`${proseBase} ${proseTheme} ${proseTweaks}`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                    table: (props: any) => (
                        <table className="w-full border-collapse border border-gray-200" {...props} />
                    ),
                    thead: (props: any) => (
                        <thead className="bg-gray-100" {...props} />
                    ),
                    th: (props: any) => (
                        <th className="px-2 py-1 font-medium bg-gray-100 text-gray-600 border-r border-gray-200 whitespace-nowrap" {...props} />
                    ),
                    td: (props: any) => (
                        <td className="p-2 border border-gray-200" {...props} />
                    ),
                    ul: (props) => <ul className="list-disc pl-5" {...props} />,
                    ol: (props) => <ol className="list-decimal pl-5" {...props} />,
                    pre: (props: any) => {
                        // extract code lang>
                        const child = Array.isArray(props.children) ? props.children[0] : props.children
                        const className: string | undefined = child?.props?.className
                        const match = className?.match(/language-([a-z0-9+#.-]+)/i)
                        const lang = match?.[1]?.toLowerCase()
                        return (
                            <div className="rounded-md overflow-hidden border border-gray-200">
                                {lang && (
                                    <div className="px-3 py-1 text-[10px] bg-gray-100 text-gray-600">
                                        {lang}
                                    </div>
                                )}
                                <pre className="overflow-x-hidden m-0" {...props} />
                            </div>
                        )
                    },
                    code: (props: any) => {
                        const { className, children, ...rest } = props
                        return (
                            <code className={`bg-transparent break-words whitespace-pre-wrap ${className || ''}`} {...rest}>
                                {children}
                            </code>
                        )
                    },
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    )
}
