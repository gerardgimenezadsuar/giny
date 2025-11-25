import { atom } from 'jotai'
import { RagFileInfo, RagStats, SelectedCitation } from '@shared/types'


export const ragFilesAtom = atom<RagFileInfo[] | null>(null)
export const ragLoadingAtom = atom<boolean>(false)
export const ragErrorAtom = atom<string | null>(null)

export const fetchRagFilesAtom = atom<null, [], Promise<void>>(null, async (get, set) => {
  if (get(ragLoadingAtom)) return
  set(ragLoadingAtom, true)
  set(ragErrorAtom, null)
  try {
    const available = await window.rag.isAvailable()
    if (!available) throw new Error('RAG no disponible')
    const files = await window.rag.listFiles()
    set(ragFilesAtom, files)
  } catch (e: any) {
    set(ragErrorAtom, e?.message || 'Error desconegut')
    set(ragFilesAtom, [])
  } finally {
    set(ragLoadingAtom, false)
  }
})

export const selectedCitationAtom = atom<SelectedCitation | null>(null)

// Stats summary
export const ragStatsAtom = atom<RagStats | null>(null)
export const fetchRagStatsAtom = atom<null, [], Promise<void>>(null, async (_get, set) => {
  const stats = await window.rag.getStats()
  set(ragStatsAtom, stats)
})



