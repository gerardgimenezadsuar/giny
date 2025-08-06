import { useAtomValue } from 'jotai'
import { LoadingScreen } from '@/screens/LoadingScreen'
import { NoModelScreen } from '@/screens/NoModelScreen'
import { MainScreen } from '@/screens/MainScreen'
import { currentScreenAtom } from '@/stores/app'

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