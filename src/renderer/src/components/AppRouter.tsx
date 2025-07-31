import { useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { LoadingScreen } from '@/screens/LoadingScreen'
import { NoModelScreen } from '@/screens/NoModelScreen'
import { MainScreen } from '@/screens/MainScreen'
import { currentScreenAtom } from '@/stores/app'
import { checkModelsAtom } from '@/stores/models'

const screenComponents = {
    loading: LoadingScreen,
    no_models: NoModelScreen,
    main: MainScreen,
} as const 

export const AppRouter = () => {

    const currentScreen = useAtomValue(currentScreenAtom)
    const [, checkModels] = useAtom(checkModelsAtom)

    useEffect(() => {
        checkModels()
    }, [checkModels])

    const ScreenComponent = screenComponents[currentScreen]
    return <ScreenComponent />
} 