import { createWriteStream } from 'fs'
import { promises as fs } from 'fs'
import path from 'path'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'
import { getAppPaths } from './fileSystem'
import { ModelDownloadProgress } from '@shared/types'


const INVALID_FILENAME_CHARS = /[^a-zA-Z0-9._-]/g

const buildFileName = (url: string, fileName?: string): string => {
    const parsed = (() => {
        try { return new URL(url) } catch { return null }
    })()
    const fallback = parsed?.pathname ? path.basename(parsed.pathname) : 'model.gguf'
    const raw = (fileName && fileName.trim().length > 0 ? fileName : fallback) || 'model.gguf'
    const sanitized = raw.replace(INVALID_FILENAME_CHARS, '_')
    if (sanitized.toLowerCase().endsWith('.gguf')) return sanitized
    return `${sanitized}.gguf`
}

interface ActiveDownload {
    controller: AbortController
}

let activeDownload: ActiveDownload | null = null

const notifyProgress = (cb: ((progress: ModelDownloadProgress) => void) | undefined, payload: ModelDownloadProgress) => {
    try {
        cb?.(payload)
    } catch (err) {
        console.error('Error sending download progress:', err)
    }
}

export const cancelModelDownload = (): boolean => {
    if (activeDownload) {
        activeDownload.controller.abort()
        return true
    }
    return false
}

export const downloadModelFromUrl = async (
    url: string,
    fileName: string | undefined,
    onProgress?: (progress: ModelDownloadProgress) => void
): Promise<{ destPath: string; fileName: string; size: number; total: number }> => {
    if (activeDownload) {
        throw new Error('Ja hi ha una descàrrega en curs')
    }

    const targetName = buildFileName(url, fileName)
    const { modelsPath } = getAppPaths()
    await fs.mkdir(modelsPath, { recursive: true })
    const destPath = path.join(modelsPath, targetName)

    try {
        await fs.access(destPath)
        throw new Error('Ja existeix un fitxer amb aquest nom al directori de models')
    } catch (err: any) {
        if (err?.code !== 'ENOENT') throw err
    }

    const controller = new AbortController()
    activeDownload = { controller }

    try {
        const response = await fetch(url, { redirect: 'follow', signal: controller.signal })
        if (!response.ok || !response.body) {
            throw new Error(`Error en descarregar el model (${response.status})`)
        }

        const total = Number(response.headers.get('content-length') || 0)
        let downloaded = 0

        const nodeStream = Readable.fromWeb(response.body as any)
        nodeStream.on('data', (chunk: Buffer) => {
            downloaded += chunk.length
            notifyProgress(onProgress, {
                status: 'progress',
                fileName: targetName,
                downloaded,
                total
            })
        })

        await pipeline(nodeStream, createWriteStream(destPath), { signal: controller.signal })

        notifyProgress(onProgress, {
            status: 'completed',
            fileName: targetName,
            downloaded,
            total,
            destPath
        })

        return { destPath, fileName: targetName, size: downloaded, total }
    } catch (err: any) {
        if (controller.signal.aborted) {
            notifyProgress(onProgress, {
                status: 'cancelled',
                fileName: targetName,
                downloaded: 0,
                total: 0
            })
            throw new Error('Descàrrega cancel·lada')
        }

        notifyProgress(onProgress, {
            status: 'error',
            fileName: targetName,
            downloaded: 0,
            total: 0,
            error: err?.message || 'Error desconegut en descarregar'
        })

        await fs.unlink(destPath).catch(() => {})
        throw err
    } finally {
        activeDownload = null
    }
}
