import { join } from 'path'
import { getAppPaths, readJsonFile, writeJsonFile, fileExists } from './fileSystem'
import { AppSettings } from '@shared/types'


const DEFAULT_SETTINGS: AppSettings = {
    autoLoadOnStart: true,
    selectedModelId: undefined,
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
