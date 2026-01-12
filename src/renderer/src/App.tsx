import { useEffect } from 'react'
import { useAtom } from 'jotai'

import { loadConversationsIndexAtom } from '@/stores/conversations'
import { loadProjectsIndexAtom } from '@/stores/projects'
import { isLoadingAtom, ragEnabledAtom, docPanelWidthAtom } from '@/stores/app'
import { checkModelsAtom, fetchAvailableModelsAtom, selectModelAtom, refreshModelStatusAtom, activateModelAtom } from '@/stores/models'
import { AppRouter } from "@/components"
import { notify } from '@/hooks/useNotification'


function App(): React.JSX.Element {

  const [, checkModels] = useAtom(checkModelsAtom)
  const [, loadConversations] = useAtom(loadConversationsIndexAtom)
  const [, fetchModels] = useAtom(fetchAvailableModelsAtom)
  const [, selectModel] = useAtom(selectModelAtom)
  const [, refreshModelStatus] = useAtom(refreshModelStatusAtom)
  const [, activateModel] = useAtom(activateModelAtom)
  const [, setAppLoading] = useAtom(isLoadingAtom)
  const [, setRagEnabled] = useAtom(ragEnabledAtom)
  const [, setDocPanelWidth] = useAtom(docPanelWidthAtom)
  const [, loadProjects] = useAtom(loadProjectsIndexAtom)

  useEffect(() => {
    const initializeApp = async () => {
      await checkModels()
      await fetchModels()
      await loadConversations()
      await loadProjects()

      try {
        const settings = await window.settings.get()
        if (settings?.ragContextEnabled !== undefined) {
          setRagEnabled(settings.ragContextEnabled)
        }
        if (settings?.docPanelWidth !== undefined) {
          setDocPanelWidth(settings.docPanelWidth)
        }
        // Restore selection (supports both local + Ollama models)
        const localModels = await window.models.getModels()
        const ollamaModels = await window.ollama.getModels().catch(() => [])
        const allModels = [...localModels, ...ollamaModels]

        // If no persisted selection, prefer Ollama by default when available
        const initialModelId = settings?.selectedModelId || (ollamaModels[0]?.id ?? null)
        if (initialModelId) {
          const selectedModel = allModels.find(m => m.id === initialModelId)
          if (selectedModel) {
            await selectModel(selectedModel)

            // Only auto-load the model if explicitly enabled in settings.
            // This prevents hard crashes on some Windows setups when a heavy model is auto-loaded at startup.
            const autoLoad = settings?.autoLoadOnStart !== false
            if (autoLoad) {
              try {
                // keep loader while the model is not loaded
                const loaded = await window.models.getLoadedModels()
                const needsLoad = !loaded.includes(selectedModel.id)
                if (needsLoad) setAppLoading(true)

                // Heuristic: avoid auto-loading very large models on startup (can crash native backends on Windows).
                // User can still load them manually from the UI.
                const modelSizeGb = (selectedModel as any)?.size
                if (typeof modelSizeGb === 'number' && modelSizeGb >= 6) {
                  await notify(
                    'Model no carregat automàticament',
                    `S'ha evitat carregar automàticament un model gran (${modelSizeGb} GB). Carrega'l manualment des de Configuració → Models.`
                  )
                } else {
                  await activateModel(selectedModel.id)
                }
              } catch (error: any) {
                // Handle model loading error (note: native crashes won't be caught here)
                const errorMessage = error?.message || `Failed to load model: ${selectedModel.name || selectedModel.id}`
                console.error('Error loading model on startup:', error)
                await notify('Error Loading Model', errorMessage)
                // Don't keep a broken selection pinned
                await selectModel(null)
                await window.settings.update({ selectedModelId: undefined })
              } finally {
                setAppLoading(false)
              }
            }
          }
        }
      } catch (e) {}

      await refreshModelStatus()
    }
    initializeApp()
  }, [checkModels, fetchModels, loadConversations, loadProjects, selectModel, refreshModelStatus, activateModel])

  return <AppRouter />
}

export default App
