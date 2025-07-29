import { RootLayout } from "./AppLayout"
import { ChatInterface } from "@/components"

function App(): React.JSX.Element {
  return (
    <RootLayout>
      <ChatInterface />
    </RootLayout>
  )
}

export default App
