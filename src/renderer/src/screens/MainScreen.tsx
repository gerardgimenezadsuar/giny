import { useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import { mainViewAtom } from '@/stores/app'

import { SettingsInterface } from '@renderer/components/SettingsInterface'
import { RootLayout } from '@renderer/AppLayout'
import { ChatInterface } from '@renderer/components/ChatInterface'
import { ProjectScreen } from '@renderer/screens/ProjectScreen'


export const MainScreen = () => {
  const mainView = useAtomValue(mainViewAtom)
  return (
    <RootLayout>
      {mainView === MAIN_VIEWS.main && <ChatInterface />}
      {mainView === MAIN_VIEWS.settings && <SettingsInterface />}
      {mainView === MAIN_VIEWS.project && <ProjectScreen />}
    </RootLayout>
  )
} 