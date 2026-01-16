import { FunctionDefinition } from '@shared/types'

export type ToolName = 'save_word_file' | 'list_directory_files' | 'fetch_url'

export interface SaveWordFileArgs {
    fileName?: string
    content: string
    title?: string
}

export interface ListDirectoryArgs {
    directoryPath: string
}

export interface FetchUrlArgs {
    url: string
    /**
     * Optional search hint. If provided, the tool will try to return focused snippets
     * around matches to reduce token usage.
     */
    query?: string
    /**
     * Maximum characters of extracted text returned (after cleaning).
     */
    maxChars?: number
    /**
     * Timeout in milliseconds for the fetch request.
     */
    timeoutMs?: number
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
    },
    fetch_url: {
        name: 'fetch_url',
        description:
            'Fetch a public HTTP(S) URL and return extracted plain text (and optional focused snippets) so the assistant can answer based on that page.',
        usage:
            'Call when the user provides a URL or asks to consult information from a specific webpage. Avoid private/local network URLs.',
        parameters: {
            type: 'object',
            properties: {
                url: {
                    type: 'string',
                    description: 'The HTTP(S) URL to fetch.'
                },
                query: {
                    type: 'string',
                    description:
                        'Optional search hint to extract only the most relevant snippets (case-insensitive substring match).'
                },
                maxChars: {
                    type: 'number',
                    description: 'Max characters of extracted text to return (default ~12000).'
                },
                timeoutMs: {
                    type: 'number',
                    description: 'Request timeout in milliseconds (default ~15000).'
                }
            },
            required: ['url'],
            additionalProperties: false
        }
    }
}

export const TOOL_LIST: FunctionDefinition[] = Object.values(TOOL_DEFINITIONS)
