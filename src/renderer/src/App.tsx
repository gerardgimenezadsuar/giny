import { RootLayout } from "./AppLayout"

function App(): React.JSX.Element {
  return (
    <RootLayout>
      <div className="flex flex-col items-center justify-center h-full">
        <span className="text-4xl">Xat Admin</span>
      </div>
    </RootLayout>
  )
}

export default App
