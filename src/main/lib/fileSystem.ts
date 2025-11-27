import { app } from 'electron'
import { join } from 'path'
import { promises as fs } from 'fs'
import { is } from '@electron-toolkit/utils'
import { ConversationIndex } from '@shared/types'
import path from 'path'
import { existsSync } from 'fs'


// Get the main paths for the app
export const getAppPaths = () => {
    const userDataPath = app.getPath('userData')
    const chatsPath = join(userDataPath, 'chats')
    const projectsPath = join(userDataPath, 'projects')
    
    // differentiate dev and prod env
    let modelsPath: string
    if (is.dev) {
        modelsPath = join(process.cwd(), 'models')
    } else {
        modelsPath = join(userDataPath, 'models')
    }
  
    return {
        userDataPath,
        chatsPath,
        modelsPath,
        projectsPath
    }
}

// Locate bundled models inside the packaged app (asar or unpacked)
const resolveBundledModelsPath = (): string | null => {
    const candidates = [
        join(process.resourcesPath, 'models'),
        join(process.resourcesPath, 'app.asar.unpacked', 'models'),
        join(process.resourcesPath, 'app.asar', 'models'),
        join(__dirname, '../models')
    ]
    for (const candidate of candidates) {
        if (existsSync(candidate)) {
            return candidate
        }
    }
    return null
}

// Copy bundled models into the user data models directory and drop stale bundled ones.
// This ensures a packaged build exposes exactly the models shipped in /models at build time.
export const syncBundledModels = async (): Promise<void> => {
    if (is.dev) return

    const bundledModelsPath = resolveBundledModelsPath()
    if (!bundledModelsPath) {
        console.warn('No bundled models found to sync')
        return
    }

    const { modelsPath } = getAppPaths()
    await fs.mkdir(modelsPath, { recursive: true })

    const bundledFiles = (await fs.readdir(bundledModelsPath)).filter(f => f.endsWith('.gguf'))
    const manifestPath = join(modelsPath, 'models-manifest.json')

    // Load previous bundled manifest (if any) to know which files can be removed safely
    let previousManifest: string[] = []
    try {
        const raw = await fs.readFile(manifestPath, 'utf-8')
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed?.files)) {
            previousManifest = parsed.files
        }
    } catch {
        // first run: reset gguf files to bundled set
        const existingFiles = (await fs.readdir(modelsPath)).filter(f => f.endsWith('.gguf'))
        if (existingFiles.length) {
            const backupDir = join(modelsPath, `backup-${Date.now()}`)
            await fs.mkdir(backupDir, { recursive: true })
            await Promise.all(
                existingFiles.map(async file => {
                    try {
                        await fs.rename(join(modelsPath, file), join(backupDir, file))
                    } catch (err) {
                        console.warn(`Failed to move legacy model ${file} to backup`, err)
                    }
                })
            )
        }
    }

    // Remove bundled models that are no longer shipped
    const removedBundled = previousManifest.filter(file => !bundledFiles.includes(file))
    for (const file of removedBundled) {
        try {
            await fs.unlink(join(modelsPath, file))
        } catch (err) {
            console.warn(`Failed to remove outdated bundled model ${file}`, err)
        }
    }

    // Copy current bundled models into user data
    for (const file of bundledFiles) {
        try {
            await fs.copyFile(join(bundledModelsPath, file), join(modelsPath, file))
        } catch (err) {
            console.error(`Failed to copy bundled model ${file}`, err)
        }
    }

    const manifest = { files: bundledFiles, updatedAt: new Date().toISOString() }
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')
}

export const initializeDirectories = async (): Promise<void> => {
    try {
        const { chatsPath, modelsPath, projectsPath } = getAppPaths()

        await fs.mkdir(chatsPath, { recursive: true })
        await fs.mkdir(modelsPath, { recursive: true })
        await fs.mkdir(projectsPath, { recursive: true })
        console.log('Directories initialized:', { chatsPath, modelsPath, projectsPath })
    } catch (error) {
        console.error('Error initializing directories:', error)
        throw error
    }
}

export const initializeConversationsIndex = async (): Promise<void> => {
    try {
        const indexPath = getConversationsIndexPath()
        
        if (!(await fileExists(indexPath))) {
            const emptyIndex: ConversationIndex = {
                conversations: [],
                lastUpdated: new Date().toISOString()
            }
            
            await writeJsonFile(indexPath, emptyIndex)
            console.log('Conversations index initialized')
        }
    } catch (error) {
        console.error('Error initializing conversations index:', error)
        throw error
    }
}

export const initializeProjectsIndex = async (): Promise<void> => {
    try {
        const indexPath = getProjectsIndexPath()
        if (!(await fileExists(indexPath))) {
            const emptyIndex = { projects: [], lastUpdated: new Date().toISOString() }
            await writeJsonFile(indexPath, emptyIndex)
            console.log('Projects index initialized')
        }
    } catch (error) {
        console.error('Error initializing projects index:', error)
        throw error
    }
}

// File check functions and getting conversations
export const getConversationPath = (id: string): string => {
    const { chatsPath } = getAppPaths()
    return join(chatsPath, `conversation_${id}.json`)
}

export const getConversationsIndexPath = (): string => {
    const { chatsPath } = getAppPaths()
    return join(chatsPath, 'conversations.json')
}

export const getProjectsIndexPath = (): string => {
    const { projectsPath } = getAppPaths()
    return join(projectsPath, 'projects.json')
}

// List all conversation files
export const listConversationFiles = async (): Promise<string[]> => {
    try {
        const { chatsPath } = getAppPaths()
        const files = await fs.readdir(chatsPath)
        return files.filter(file => 
            file.startsWith('conversation_') && file.endsWith('.json')
        )
    } catch (error) {
        console.error('Error listing conversation files:', error)
        return []
    }
} 

// Check if a file exists
export const fileExists = async (path: string): Promise<boolean> => {
    try {
        await fs.access(path)
        return true
    } catch {
        return false
    }
}

// Read, write and delete a JSON file safely
export const readJsonFile = async <T>(path: string): Promise<T | null> => {
    try {
        if (!(await fileExists(path))) {
            return null
        }
        const content = await fs.readFile(path, 'utf-8')
        return JSON.parse(content) as T
    } catch (error) {
        console.error(`Error reading file ${path}:`, error)
        return null
    }
}

export const writeJsonFile = async <T>(path: string, data: T): Promise<void> => {
    try {
        const content = JSON.stringify(data, null, 2)
        await fs.writeFile(path, content, 'utf-8')
    } catch (error) {
        console.error(`Error writing file ${path}:`, error)
        throw error
    }
}

export const deleteFile = async (path: string): Promise<void> => {
    try {
        if (await fileExists(path)) {
            await fs.unlink(path)
        }
    } catch (error) {
        console.error(`Error deleting file ${path}:`, error)
        throw error
    }
}

// Get folder bytes recursively
export const getFolderSize = async (folderPath: string): Promise<number> => {
    async function walk(currentPath: string): Promise<number> {
        try {
            const dir = await fs.readdir(currentPath, { withFileTypes: true })
            let total = 0
            for (const d of dir) {
                const full = path.join(currentPath, d.name)
                if (d.isDirectory()) {
                    total += await walk(full)
                } else if (d.isFile()) {
                    const stat = await fs.stat(full)
                    total += stat.size
                }
            }
            return total
        } catch {
            return 0
        }
    }
    return walk(folderPath)
}
