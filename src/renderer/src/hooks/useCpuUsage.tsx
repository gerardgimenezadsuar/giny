import { useState, useEffect } from 'react'
import { REFRESH_CPU_INTERVAL } from '@shared/constants'
import { CpuUsage } from '@shared/types'


export const useCpuUsage = () => {

  const [cpuUsage, setCpuUsage] = useState<CpuUsage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCpuUsage = async () => {
      try {
          setError(null)
          const usage = await window.system.getUsage()
          setCpuUsage(usage)
      } catch (err) {
          setError(err instanceof Error ? err.message : 'Error getting CPU usage')
      } finally {
          setLoading(false)
      }
  }

  useEffect(() => {
    fetchCpuUsage()
    const interval = setInterval(fetchCpuUsage, REFRESH_CPU_INTERVAL)
    return () => clearInterval(interval)
  }, [REFRESH_CPU_INTERVAL])

  return {
    cpuUsage,
    loading,
    error,
    refetch: fetchCpuUsage
  }
} 