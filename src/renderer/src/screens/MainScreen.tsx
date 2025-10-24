import { useAtomValue } from 'jotai'
import { RootLayout } from '../AppLayout'
import { ChatInterface } from '../components/ChatInterface'
import { mainViewAtom } from '@/stores/app'
import { SettingsInterface } from '@renderer/components/SettingsInterface'
import { MAIN_VIEWS } from '@shared/constants'


export const MainScreen = () => {
  const mainView = useAtomValue(mainViewAtom)
  return (
    <RootLayout>
      {mainView === MAIN_VIEWS.main ? <ChatInterface /> : <SettingsInterface />}
    </RootLayout>
  )
} 