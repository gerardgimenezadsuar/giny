import { useEffect } from 'react'
import { useAtom } from 'jotai'
import { AppRouter } from "@/components"
import { checkModelsAtom } from '@/stores/models'
import { loadConversationsIndexAtom } from '@/stores/conversations'

function App(): React.JSX.Element {

  const [, checkModels] = useAtom(checkModelsAtom)
  const [, loadConversations] = useAtom(loadConversationsIndexAtom)

  useEffect(() => {
    const initializeApp = async () => {
      await checkModels()
      await loadConversations()
    }
    initializeApp()
  }, [checkModels, loadConversations])

  return <AppRouter />
}

export default App
