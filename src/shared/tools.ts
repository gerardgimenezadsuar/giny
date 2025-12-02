import { FunctionDefinition } from '@shared/types'

export type ToolName = 'save_word_file'

export interface SaveWordFileArgs {
    fileName?: string
    content: string
    title?: string
}

export const TOOL_DEFINITIONS: Record<ToolName, FunctionDefinition> = {
    save_word_file: {
        name: 'save_word_file',
        description: 'Save a .docx Word document on the desktop with the provided text content.',
        parameters: {
            type: 'object',
            properties: {
                fileName: {
                    type: 'string',
                    description: 'Base name for the Word document (no extension). Unsafe characters will be sanitized.'
                },
                title: {
                    type: 'string',
                    description: 'Optional heading that will be placed before the content.'
                },
                content: {
                    type: 'string',
                    description: 'Plain text body that should be written inside the document.'
                }
            },
            required: ['content'],
            additionalProperties: false
        }
    }
}

export const TOOL_LIST: FunctionDefinition[] = Object.values(TOOL_DEFINITIONS)
