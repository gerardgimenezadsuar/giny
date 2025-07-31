import { ElectronAPI } from '@electron-toolkit/preload'
import { CpuUsage, RamInfo, Model } from '@shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    system: {
      getUsage: () => Promise<CpuUsage>
      getRam: () => Promise<RamInfo>
    }
    models: {
      checkModels: () => Promise<boolean>
      getModels: () => Promise<Model[]>
    }
  }
}
