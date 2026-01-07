import { FunctionDefinition } from '@shared/types'

export type ToolName = 'save_word_file' | 'list_directory_files'

export interface SaveWordFileArgs {
    fileName?: string
    content: string
    title?: string
}

export interface ListDirectoryArgs {
    directoryPath: string
}

export const TOOL_DEFINITIONS: Record<ToolName, FunctionDefinition> = {
    save_word_file: {
        name: 'save_word_file',
        description: 'Save a .docx Word document on the desktop with the provided text content.',
        usage: 'Call when the user explicitly requests to create or save a Word/DOCX file.',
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
    },
    list_directory_files: {
        name: 'list_directory_files',
        description: 'List the files and folders contained inside a specific directory path.',
        usage: 'Call when the user wants to inspect which files exist in a given folder or path.',
        parameters: {
            type: 'object',
            properties: {
                directoryPath: {
                    type: 'string',
                    description: 'Absolute or relative path to the directory to inspect.'
                }
            },
            required: ['directoryPath'],
            additionalProperties: false
        }
    }
}

export const TOOL_LIST: FunctionDefinition[] = Object.values(TOOL_DEFINITIONS)
