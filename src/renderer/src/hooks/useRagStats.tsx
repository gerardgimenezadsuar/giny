import { useEffect, useMemo } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'

import { fetchRagStatsAtom, ragStatsAtom } from '@/stores/rag'


export const useRagStats = () => {

  const stats = useAtomValue(ragStatsAtom)
  const fetchStats = useSetAtom(fetchRagStatsAtom)

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const indexedFolders = useMemo(
    () => stats?.indexedFolders ?? [],
    [stats]
  )

  return {
    stats,
    indexedFolders,
    refresh: fetchStats,
  }
}


