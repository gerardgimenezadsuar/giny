import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import { FunctionCallResult } from '@shared/types'
import { SaveWordFileArgs, ToolName, TOOL_LIST } from '@shared/tools'

export type ExecuteToolPayload = {
    name: ToolName
    args?: Record<string, any>
}

export const listTools = () => TOOL_LIST

export const executeTool = async ({ name, args }: ExecuteToolPayload): Promise<FunctionCallResult> => {
    switch (name) {
        case 'save_word_file':
            return saveWordFile(args as SaveWordFileArgs)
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


