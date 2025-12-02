import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import { FunctionCallResult } from '@shared/types'
import { ListDirectoryArgs, SaveWordFileArgs, ToolName, TOOL_LIST } from '@shared/tools'

export type ExecuteToolPayload = {
    name: ToolName
    args?: Record<string, any>
}

export const listTools = () => TOOL_LIST

export const executeTool = async ({ name, args }: ExecuteToolPayload): Promise<FunctionCallResult> => {
    switch (name) {
        case 'save_word_file':
            return saveWordFile(args as SaveWordFileArgs)
        case 'list_directory_files':
            return listDirectoryFiles(args as ListDirectoryArgs)
        default:
            return {
                success: false,
                error: `Tool "${name}" is not implemented`
            }
    }
}

const sanitizeFileName = (fileName: string): string =>
    fileName
        .replace(/[<>:"/\\|?*]+/g, '_')
        .replace(/\s+/g, ' ')
        .trim() || 'AI_Note'

const saveWordFile = async (rawArgs?: SaveWordFileArgs): Promise<FunctionCallResult> => {
    try {
        const args = rawArgs || { content: '' }
        if (!args.content || typeof args.content !== 'string') {
            return { success: false, error: 'Missing "content" string for save_word_file tool' }
        }

        const desktopPath = path.join(os.homedir(), 'Desktop')
        const safeBaseName = sanitizeFileName(args.fileName || `AI_Note_${new Date().toISOString().replace(/[:.]/g, '-')}`)
        const targetPath = path.join(desktopPath, `${safeBaseName}.docx`)

        const paragraphs: Paragraph[] = []
        if (args.title) {
            paragraphs.push(
                new Paragraph({
                    heading: HeadingLevel.HEADING_1,
                    children: [new TextRun({ text: args.title, bold: true })]
                })
            )
        }

        const contentLines = args.content.split(/\r?\n/)
        for (const line of contentLines) {
            paragraphs.push(new Paragraph(line || ' '))
        }

        if (paragraphs.length === 0) {
            paragraphs.push(new Paragraph(' '))
        }

        const doc = new Document({
            sections: [
                {
                    children: paragraphs
                }
            ]
        })

        await fs.mkdir(path.dirname(targetPath), { recursive: true })
        const buffer = await Packer.toBuffer(doc)
        await fs.writeFile(targetPath, buffer)

        console.log('[Tools] save_word_file executed', { targetPath })

        return {
            success: true,
            data: {
                path: targetPath,
                fileName: `${safeBaseName}.docx`
            }
        }
    } catch (error: any) {
        console.error('[Tools] save_word_file error', error)
        return {
            success: false,
            error: error?.message || 'Failed to create Word document'
        }
    }
}

const listDirectoryFiles = async (rawArgs?: ListDirectoryArgs): Promise<FunctionCallResult> => {
    try {
        const directoryPath = rawArgs?.directoryPath
        if (!directoryPath || typeof directoryPath !== 'string') {
            return { success: false, error: 'Missing "directoryPath" string for list_directory_files tool' }
        }

        const resolvedPath = path.resolve(directoryPath)
        const stats = await fs.stat(resolvedPath)
        if (!stats.isDirectory()) {
            return { success: false, error: `"${resolvedPath}" is not a directory` }
        }

        const dirEntries = await fs.readdir(resolvedPath, { withFileTypes: true })
        const entries = await Promise.all(
            dirEntries.map(async (entry) => {
                const entryPath = path.join(resolvedPath, entry.name)
                const type = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : 'other'
                let size: number | undefined

                if (entry.isFile()) {
                    try {
                        const fileStat = await fs.stat(entryPath)
                        size = fileStat.size
                    } catch {
                        size = undefined
                    }
                }

                return {
                    name: entry.name,
                    type,
                    size
                }
            })
        )

        console.log('[Tools] list_directory_files executed', { directory: resolvedPath, count: entries.length })

        return {
            success: true,
            data: {
                directory: resolvedPath,
                entries
            }
        }
    } catch (error: any) {
        console.error('[Tools] list_directory_files error', error)
        return {
            success: false,
            error: error?.message || 'Failed to inspect directory'
        }
    }
}


