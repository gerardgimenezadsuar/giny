import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import { FunctionCallResult } from '@shared/types'
import { FetchUrlArgs, ListDirectoryArgs, SaveWordFileArgs, ToolName, TOOL_LIST } from '@shared/tools'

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
        case 'fetch_url':
            return fetchUrl(args as FetchUrlArgs)
        default:
            return {
                success: false,
                error: `Tool "${name}" is not implemented`
            }
    }
}

const DEFAULT_FETCH_TIMEOUT_MS = 15_000
const DEFAULT_MAX_CHARS = 12_000
const MAX_FETCH_BYTES = 512 * 1024 // 512 KB

const isPrivateIpV4 = (ip: string): boolean => {
    const parts = ip.split('.').map((x) => Number(x))
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false
    const [a, b] = parts
    if (a === 10) return true
    if (a === 127) return true
    if (a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    return false
}

const isBlockedHostname = (hostname: string): boolean => {
    const h = (hostname || '').toLowerCase().trim()
    if (!h) return true
    if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0') return true
    if (h === '::1') return true
    if (h.endsWith('.local')) return true
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) && isPrivateIpV4(h)) return true
    return false
}

const decodeHtmlEntities = (text: string): string => {
    if (!text) return ''
    return text
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&#(\d+);/g, (_m, d) => {
            const code = Number(d)
            if (!Number.isFinite(code)) return _m
            try {
                return String.fromCodePoint(code)
            } catch {
                return _m
            }
        })
        .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
            const code = parseInt(hex, 16)
            if (!Number.isFinite(code)) return _m
            try {
                return String.fromCodePoint(code)
            } catch {
                return _m
            }
        })
}

const htmlToText = (html: string): { title?: string; text: string } => {
    const raw = html || ''
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim().replace(/\s+/g, ' ')) : undefined

    let cleaned = raw
    cleaned = cleaned.replace(/<script[\s\S]*?<\/script>/gi, ' ')
    cleaned = cleaned.replace(/<style[\s\S]*?<\/style>/gi, ' ')
    cleaned = cleaned.replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')

    cleaned = cleaned.replace(/<br\s*\/?>/gi, '\n')
    cleaned = cleaned.replace(/<\/p\s*>/gi, '\n')
    cleaned = cleaned.replace(/<\/h[1-6]\s*>/gi, '\n')
    cleaned = cleaned.replace(/<\/li\s*>/gi, '\n')

    // strip remaining tags
    cleaned = cleaned.replace(/<[^>]+>/g, ' ')
    cleaned = decodeHtmlEntities(cleaned)

    // normalize whitespace
    cleaned = cleaned
        .replace(/\r/g, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim()

    return { title, text: cleaned }
}

const readResponseTextWithLimit = async (response: Response, maxBytes: number): Promise<string> => {
    if (!response.body) {
        return await response.text()
    }

    // Web streams API (Node/Electron)
    const reader = (response.body as any).getReader?.()
    if (!reader) {
        const text = await response.text()
        const bytes = new TextEncoder().encode(text).byteLength
        if (bytes > maxBytes) throw new Error(`Response too large (${bytes} bytes)`)
        return text
    }

    const chunks: Uint8Array[] = []
    let total = 0
    while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = value as Uint8Array
        total += chunk.byteLength
        if (total > maxBytes) {
            try {
                reader.cancel?.('Response too large')
            } catch {
                // ignore
            }
            throw new Error(`Response too large (>${maxBytes} bytes)`)
        }
        chunks.push(chunk)
    }

    const merged = new Uint8Array(total)
    let offset = 0
    for (const c of chunks) {
        merged.set(c, offset)
        offset += c.byteLength
    }
    return new TextDecoder('utf-8').decode(merged)
}

const buildSnippets = (text: string, query: string, maxSnippets = 5): Array<{ index: number; snippet: string }> => {
    const hay = (text || '').toLowerCase()
    const needle = (query || '').toLowerCase().trim()
    if (!needle) return []

    const snippets: Array<{ index: number; snippet: string }> = []
    let from = 0
    while (snippets.length < maxSnippets) {
        const idx = hay.indexOf(needle, from)
        if (idx < 0) break
        const start = Math.max(0, idx - 200)
        const end = Math.min(text.length, idx + needle.length + 200)
        const rawSnippet = text.slice(start, end).replace(/\s+/g, ' ').trim()
        snippets.push({ index: idx, snippet: rawSnippet })
        from = idx + needle.length
    }
    return snippets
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

const fetchUrl = async (rawArgs?: FetchUrlArgs): Promise<FunctionCallResult> => {
    try {
        const url = rawArgs?.url
        if (!url || typeof url !== 'string') {
            return { success: false, error: 'Missing "url" string for fetch_url tool' }
        }

        let parsed: URL
        try {
            parsed = new URL(url)
        } catch {
            return { success: false, error: `Invalid URL: "${url}"` }
        }

        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return { success: false, error: 'Only http/https URLs are allowed' }
        }

        if (isBlockedHostname(parsed.hostname)) {
            return { success: false, error: 'Blocked hostname (local/private network URLs are not allowed)' }
        }

        const timeoutMs =
            typeof rawArgs?.timeoutMs === 'number' && Number.isFinite(rawArgs.timeoutMs)
                ? Math.max(1000, Math.min(60_000, rawArgs.timeoutMs))
                : DEFAULT_FETCH_TIMEOUT_MS

        const maxChars =
            typeof rawArgs?.maxChars === 'number' && Number.isFinite(rawArgs.maxChars)
                ? Math.max(1000, Math.min(200_000, Math.floor(rawArgs.maxChars)))
                : DEFAULT_MAX_CHARS

        const controller = new AbortController()
        const t = setTimeout(() => controller.abort('timeout'), timeoutMs)

        let response: Response
        try {
            response = await fetch(parsed.toString(), {
                method: 'GET',
                redirect: 'follow',
                signal: controller.signal,
                headers: {
                    'accept': 'text/html,text/plain;q=0.9,*/*;q=0.8',
                    'user-agent': 'giny/1.0 (fetch_url tool)'
                }
            })
        } finally {
            clearTimeout(t)
        }

        const contentType = (response.headers.get('content-type') || '').toLowerCase()
        const isTextual = contentType.includes('text/') || contentType.includes('application/json') || contentType.includes('application/xml') || contentType.includes('application/xhtml+xml')
        if (!isTextual) {
            return {
                success: false,
                error: `Unsupported content-type: ${contentType || 'unknown'}`
            }
        }

        const rawText = await readResponseTextWithLimit(response, MAX_FETCH_BYTES)

        let title: string | undefined
        let text = rawText
        if (contentType.includes('text/html') || /<\/?[a-z][\s\S]*>/i.test(rawText)) {
            const extracted = htmlToText(rawText)
            title = extracted.title
            text = extracted.text
        } else {
            text = (rawText || '').replace(/\r/g, '').trim()
        }

        if (!text) {
            return { success: false, error: 'Fetched content was empty after cleaning' }
        }

        const query = typeof rawArgs?.query === 'string' ? rawArgs.query : undefined
        const snippets = query ? buildSnippets(text, query) : []

        const finalText = text.length > maxChars ? text.slice(0, maxChars) : text

        console.log('[Tools] fetch_url executed', { url: parsed.toString(), status: response.status, contentType })

        return {
            success: true,
            data: {
                url: parsed.toString(),
                finalUrl: response.url || parsed.toString(),
                status: response.status,
                ok: response.ok,
                contentType: contentType || undefined,
                title,
                text: finalText,
                truncated: text.length > maxChars,
                query,
                snippets
            }
        }
    } catch (error: any) {
        const msg = error?.name === 'AbortError' ? 'Request timed out' : error?.message || 'Failed to fetch URL'
        console.error('[Tools] fetch_url error', error)
        return { success: false, error: msg }
    }
}


