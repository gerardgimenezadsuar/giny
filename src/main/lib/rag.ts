import { app, dialog } from 'electron'
import path from 'path'
import { RagIndexResult, RagSearchResult, RagStats, RagFileInfo } from '@shared/types'
import { getSecureApiKey } from './settings'


type RagEngine = {
  initialize(): void
  indexFolder(folderPath: string, apiKey: string): Promise<RagIndexResult>
  search(query: string, apiKey: string, topK?: number): Promise<RagSearchResult[]>
  getStats(): RagStats
  clear(): void
  listFiles(): Promise<string[]>
  deleteFile(filePath: string): void
  selectFolders(): Promise<string[]>
}

// Lazy load the Rust module
let ragModule: { RagEngine: new (dbPath: string) => RagEngine } | null = null
let ragEngine: RagEngine | null = null

const loadRagModule = async () => {
  if (ragModule) return ragModule

  try {
    if (app.isPackaged) {
      const resourceCandidates = [
        path.join(process.resourcesPath, 'rust-rag'),
        path.join(app.getAppPath(), 'rust-rag')
      ]

      for (const candidate of resourceCandidates) {
        try {
          ragModule = require(candidate)
          return ragModule
        } catch (_error) {
          try {
            const candidateIndex = path.join(candidate, 'index.js')
            ragModule = require(candidateIndex)
            return ragModule
          } catch {
            // try next candidate
          }
        }
      }
    } else {
      ragModule = require('../../rust-rag')
      return ragModule
    }
  } catch (error) {
    console.error('Failed to load RAG module:', error)
    throw new Error(
      'RAG module not found. Please build the Rust module first: cd rust-rag && npm run build'
    )
  }
}

// TODO: Handle diferents entorns prod vs dev

const getRagEngine = async (): Promise<RagEngine> => {
  if (ragEngine) return ragEngine

  const module = await loadRagModule()
  const dbPath = path.join(app.getPath('userData'), 'rag.db')

  if (!module || !module.RagEngine) {
    throw new Error('RAG module loaded but RagEngine not found')
  }
  ragEngine = new module.RagEngine(dbPath)
  ragEngine.initialize()

  return ragEngine
}

const resolveApiKey = async (providedKey?: string): Promise<string> => {
  const trimmedProvided = providedKey?.trim()
  if (trimmedProvided) {
    return trimmedProvided
  }

  const stored = await getSecureApiKey()
  if (stored && stored.trim()) {
    return stored.trim()
  }

  const envKey =
    process.env.OPENAI_API_KEY?.trim() ?? process.env.VITE_OPENAI_API_KEY?.trim()
  if (envKey) {
    return envKey
  }

  throw new Error(
    'OpenAI API key is not configured. Set it via the app settings or add OPENAI_API_KEY to your .env file.'
  )
}

export const indexFolder = async (
  folderPath: string,
  providedApiKey?: string
): Promise<RagIndexResult> => {
  const engine = await getRagEngine()
  const apiKey = await resolveApiKey(providedApiKey)
  return (engine as any).indexFolder(folderPath, apiKey)
}

// Search and manipulateindexed content
export const searchRag = async (
  query: string,
  topK: number = 5,
  providedApiKey?: string
): Promise<RagSearchResult[]> => {
  const engine = await getRagEngine()
  const apiKey = await resolveApiKey(providedApiKey)
  return (engine as any).search(query, apiKey, topK)
}

export const getRagStats = async (): Promise<RagStats> => {
  const engine = await getRagEngine()
  return Promise.resolve(engine.getStats())
}

export const clearRag = async (): Promise<void> => {
  const engine = await getRagEngine()
  engine.clear()
}

export const listRagFiles = async (): Promise<RagFileInfo[]> => {
  const engine = await getRagEngine()
  const files = await engine.listFiles()
  const fs = await import('fs/promises')
  const results: RagFileInfo[] = []
  for (const filePath of files) {
    try {
      const stat = await fs.stat(filePath)
      results.push({ path: filePath, size: stat.size })
    } catch {
      results.push({ path: filePath, size: null })
    }
  }
  return results
}

export const deleteRagFile = async (filePath: string): Promise<void> => {
  const engine = await getRagEngine()
  engine.deleteFile(filePath)
}

// format search results as context for LLM
export const formatRagContext = (results: RagSearchResult[]): string => {
  if (results.length === 0) {
    return ''
  }

  let context = 'Relevant context from indexed documents:\n\n'

  for (let i = 0; i < results.length; i++) {
    const result = results[i]
    context += `[Document ${i + 1}: ${result.filePath} (similarity: ${result.similarity.toFixed(2)})]\n`
    context += `${result.content}\n\n`
  }

  return context
}

export const isRagAvailable = async (): Promise<boolean> => {
  try {
    await loadRagModule()
    return true
  } catch {
    return false
  }
}

export const selectFolders = async (): Promise<string[]> => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'multiSelections'],
    title: 'Select folders to index for RAG',
    buttonLabel: 'Index Selected Folders'
  })

  if (result.canceled) {
    return []
  }

  return result.filePaths
}
