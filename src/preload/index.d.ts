import { ElectronAPI } from '@electron-toolkit/preload'
import { CpuUsage } from '@shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    cpu: {
      getUsage: () => Promise<CpuUsage>
    }
  }
}
