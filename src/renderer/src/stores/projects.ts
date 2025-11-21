import { atom } from 'jotai'

export interface ProjectSummary {
	id: string
	name: string
	createdAt: string
	updatedAt: string
}

export interface Project extends ProjectSummary {}

export const projectsIndexAtom = atom<ProjectSummary[]>([])
export const isLoadingProjectsAtom = atom<boolean>(false)
export const isSavingProjectAtom = atom<boolean>(false)

export const hasProjectsAtom = atom(
	(get) => get(projectsIndexAtom).length > 0
)

export const loadProjectsIndexAtom = atom(
	null,
	async (_get, set) => {
		try {
			set(isLoadingProjectsAtom, true)
			const projects = await (window as any).projects.loadIndex()
			set(projectsIndexAtom, Array.isArray(projects) ? projects : [])
		} catch (error) {
			console.error('Error loading projects index:', error)
			set(projectsIndexAtom, [])
		} finally {
			set(isLoadingProjectsAtom, false)
		}
	}
)

export const createProjectAtom = atom(
	null,
	async (get, set, name: string) => {
		try {
			set(isSavingProjectAtom, true)
			const project: Project = await (window as any).projects.create(name)
			const currentIndex = get(projectsIndexAtom)
			set(projectsIndexAtom, [project, ...currentIndex])
			return project
		} catch (error) {
			console.error('Error creating project:', error)
			throw error
		} finally {
			set(isSavingProjectAtom, false)
		}
	}
)

export const renameProjectAtom = atom(
	null,
	async (get, set, id: string, newName: string) => {
		try {
			const project: Project | null = await (window as any).projects.load(id)
			if (!project) return false
			const updated: Project = { ...project, name: newName, updatedAt: new Date().toISOString() }
			const success = await (window as any).projects.save(updated)
			if (success) {
				const currentIndex = get(projectsIndexAtom)
				set(projectsIndexAtom, currentIndex.map(p => p.id === id ? { ...p, name: newName, updatedAt: updated.updatedAt } : p))
			}
			return success
		} catch (error) {
			console.error('Error renaming project:', error)
			return false
		}
	}
)

export const deleteProjectAtom = atom(
	null,
	async (get, set, id: string) => {
		try {
			const success = await (window as any).projects.delete(id)
			if (success) {
				const currentIndex = get(projectsIndexAtom)
				set(projectsIndexAtom, currentIndex.filter(p => p.id !== id))
			}
			return success
		} catch (error) {
			console.error('Error deleting project:', error)
			return false
		}
	}
)


