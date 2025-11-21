import { FunctionCallResult, FunctionDefinition } from '@shared/types'
import { indexFolder } from '../rag'
import { getSecureApiKey } from '../settings'


export interface IndexFolderParams {
    folderPath: string
}

export const indexFolderDefinition: FunctionDefinition = {
    name: 'indexFolder',
    description: 'Index all files in a folder for RAG (Retrieval-Augmented Generation). This builds a BM25 full-text index for supported text files (semantic embeddings currently disabled). Use this when the user wants to enable lexical search over their documents.',
    parameters: {
        type: 'object',
        properties: {
            folderPath: {
                type: 'string',
                description: 'The absolute path to the folder to index. All text files in this folder and its subdirectories will be processed.',
            },
        },
        required: ['folderPath'],
        additionalProperties: false,
    },
}

export const indexFolderHandler = async (
    params: IndexFolderParams
): Promise<FunctionCallResult> => {
    try {
        const { folderPath } = params

        const apiKey = (await getSecureApiKey()) ?? ''

        const result = await indexFolder(folderPath, apiKey)

        return {
            success: true,
            data: {
                message: `Successfully indexed folder: ${folderPath}`,
                totalFiles: result.totalFiles,
                totalChunks: result.totalChunks,
                failedFiles: result.failedFiles,
                summary: `Indexed ${result.totalFiles} files with ${result.totalChunks} chunks. ${result.failedFiles.length > 0 ? `Failed to process ${result.failedFiles.length} files.` : 'All files processed successfully.'}`,
            },
        }
    } catch (error) {
        console.error('Error indexing folder:', error)
        return {
            success: false,
            error: `Failed to index folder: ${error instanceof Error ? error.message : String(error)}`,
        }
    }
}
