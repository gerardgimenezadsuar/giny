import { CpuUsage } from '@shared/types'
import { useState, useEffect } from 'react'


export const useCpuUsage = (refreshInterval = 5000) => {

  const [cpuUsage, setCpuUsage] = useState<CpuUsage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCpuUsage = async () => {
      try {
          setError(null)
          const usage = await window.cpu.getUsage()
          setCpuUsage(usage)
      } catch (err) {
          setError(err instanceof Error ? err.message : 'Error getting CPU usage')
      } finally {
          setLoading(false)
      }
  }

  useEffect(() => {
    fetchCpuUsage()
    const interval = setInterval(fetchCpuUsage, refreshInterval)
    return () => clearInterval(interval)
  }, [refreshInterval])

  return {
    cpuUsage,
    loading,
    error,
    refetch: fetchCpuUsage
  }
} 