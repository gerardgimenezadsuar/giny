import { useAtomValue } from 'jotai'

import { MAIN_VIEWS } from '@shared/constants'
import { mainViewAtom } from '@/stores/app'

import { RootLayout } from '@/AppLayout'
import { SettingsInterface } from '@/components/SettingsInterface'
import { ChatInterface } from '@/components/ChatInterface'
import { ProjectScreen } from '@/screens/ProjectScreen'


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