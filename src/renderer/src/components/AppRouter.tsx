import { useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { LoadingScreen } from '../screens/LoadingScreen'
import { NoModelScreen } from '@renderer/screens/NoModelScreen'
import { MainScreen } from '@renderer/screens/MainScreen'
import { currentScreenAtom } from '@renderer/stores/app'
import { checkModelsAtom } from '@renderer/stores/models'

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