import { readJsonFile, writeJsonFile, getProjectsIndexPath } from './fileSystem'


export interface ProjectSummary {
	id: string
	name: string
	createdAt: string
	updatedAt: string
	folders?: string[]
}

interface ProjectsIndex {
	projects: ProjectSummary[]
	lastUpdated: string
}

const generateProjectId = (): string => `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

export const loadProjectsIndex = async (): Promise<ProjectSummary[]> => {
	try {
		const indexPath = getProjectsIndexPath()
		const index = await readJsonFile<ProjectsIndex>(indexPath)
		return index?.projects || []
	} catch (error) {
		console.error('Error loading projects index:', error)
		return []
	}
}

export const createProject = async (name: string, folders: string[] = []): Promise<ProjectSummary> => {
	const id = generateProjectId()
	const now = new Date().toISOString()
	const project: ProjectSummary = { id, name, createdAt: now, updatedAt: now, folders }
	await addProjectToIndex(project)
	return project
}

export const loadProject = async (id: string): Promise<ProjectSummary | null> => {
	try {
		const indexPath = getProjectsIndexPath()
		const index = await readJsonFile<ProjectsIndex>(indexPath)
		if (!index) return null
		return index.projects.find(p => p.id === id) || null
	} catch (error) {
		console.error('Error loading project:', error)
		return null
	}
}

export const saveProject = async (project: ProjectSummary): Promise<boolean> => {
	try {
		const indexPath = getProjectsIndexPath()
		const index = (await readJsonFile<ProjectsIndex>(indexPath)) || { projects: [], lastUpdated: new Date().toISOString() }
		const existingIndex = index.projects.findIndex(p => p.id === project.id)
		project.updatedAt = new Date().toISOString()
		if (existingIndex !== -1) index.projects[existingIndex] = project
		else index.projects.unshift(project)
		index.lastUpdated = new Date().toISOString()
		await writeJsonFile(indexPath, index)
		return true
	} catch (error) {
		console.error('Error saving project:', error)
		return false
	}
}

export const deleteProject = async (id: string): Promise<boolean> => {
	try {
		const indexPath = getProjectsIndexPath()
		const index = (await readJsonFile<ProjectsIndex>(indexPath)) || { projects: [], lastUpdated: new Date().toISOString() }
		index.projects = index.projects.filter(p => p.id !== id)
		index.lastUpdated = new Date().toISOString()
		await writeJsonFile(indexPath, index)
		return true
	} catch (error) {
		console.error('Error deleting project:', error)
		return false
	}
}

const addProjectToIndex = async (project: ProjectSummary): Promise<void> => {
	const indexPath = getProjectsIndexPath()
	const index = (await readJsonFile<ProjectsIndex>(indexPath)) || { projects: [], lastUpdated: new Date().toISOString() }
	index.projects.unshift(project)
	index.lastUpdated = new Date().toISOString()
	await writeJsonFile(indexPath, index)
}
