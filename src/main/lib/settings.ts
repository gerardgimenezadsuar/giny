import { join } from 'path'
import { getAppPaths, readJsonFile, writeJsonFile, fileExists } from './fileSystem'
import { DEFAULT_CONTEXT_CAP, DEFAULT_RAG_TOP_K, MODEL_DEFAULTS, DEFAULT_MAX_LOADED_MODELS } from '@shared/constants'
import { AppSettings } from '@shared/types'
import keytar from 'keytar'


const DEFAULT_SETTINGS: AppSettings = {
    autoLoadOnStart: true,
    selectedModelId: undefined,
    ragContextEnabled: false,
    ContextCapBytes: DEFAULT_CONTEXT_CAP,
    maxLoadedModels: DEFAULT_MAX_LOADED_MODELS,
    ragTopK: DEFAULT_RAG_TOP_K,
    notificationsEnabled: true,
    modelConfigMode: 'global',
    globalModelConfig: MODEL_DEFAULTS,
    modelConfigs: {},
    // Ollama settings
    ollamaEnabled: false,
    ollamaBaseUrl: 'http://localhost:11434'
}

const getSettingsPath = (): string => {
    const { userDataPath } = getAppPaths()
    return join(userDataPath, 'settings.json')

}

export const loadSettings = async (): Promise<AppSettings> => {
    const settingsPath = getSettingsPath()
    try {
        if (!(await fileExists(settingsPath))) {
            await writeJsonFile(settingsPath, DEFAULT_SETTINGS)
            return DEFAULT_SETTINGS
        }
        const settings = await readJsonFile<AppSettings>(settingsPath)
        return settings ?? DEFAULT_SETTINGS
    } catch {
        return DEFAULT_SETTINGS
    }
}

const saveSettings = async (settings: AppSettings): Promise<boolean> => {
    try {
        const settingsPath = getSettingsPath()
        await writeJsonFile(settingsPath, settings)
        return true
    } catch {
        return false
    }
}

export const updateSettings = async (partial: Partial<AppSettings>): Promise<AppSettings> => {
    const current = await loadSettings()
    const updated: AppSettings = { ...current, ...partial }
    await saveSettings(updated)
    return updated
}

// API key storage keytar
const KEYTAR_SERVICE = 'xat-admin-cat'
const KEYTAR_ACCOUNT = 'default'

export const getSecureApiKey = async (): Promise<string | null> => {
    try {
        const value = await keytar.getPassword(KEYTAR_SERVICE, KEYTAR_ACCOUNT)
        return value ?? null
    } catch {
        return null
    }
}

export const setSecureApiKey = async (apiKey: string): Promise<boolean> => {
    if (!apiKey || typeof apiKey !== 'string') return false
    try {
        await keytar.setPassword(KEYTAR_SERVICE, KEYTAR_ACCOUNT, apiKey)
        return true
    } catch {
        return false
    }
}
