import { useEffect, useMemo } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'

import { fetchRagStatsAtom, ragStatsAtom } from '@renderer/stores/rag'


export const useRagStats = () => {

  const stats = useAtomValue(ragStatsAtom)
  const fetchStats = useSetAtom(fetchRagStatsAtom)

  useEffect(() => {
    if (!stats) {
      fetchStats()
    }
  }, [stats, fetchStats])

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


