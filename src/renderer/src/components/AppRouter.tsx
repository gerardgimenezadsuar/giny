import { useAtomValue } from 'jotai'
import { currentScreenAtom } from '@/stores/app'

import { LoadingScreen } from '@/screens/LoadingScreen'
import { NoModelScreen } from '@/screens/NoModelScreen'
import { MainScreen } from '@/screens/MainScreen'

const screenComponents = {
    loading: LoadingScreen,
    no_models: NoModelScreen,
    main: MainScreen,
} as const 

export const AppRouter = () => {
    const currentScreen = useAtomValue(currentScreenAtom)
    const ScreenComponent = screenComponents[currentScreen]
    return <ScreenComponent />
} 