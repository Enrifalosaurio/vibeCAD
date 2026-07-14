import { useEffect } from 'react'
import Toolbar from './components/Toolbar'
import ChatPanel from './components/ChatPanel'
import Viewport from './components/Viewport'
import CodeEditor from './components/CodeEditor'
import { useAppStore } from './store/appStore'

export default function App(): React.JSX.Element {
  // Compila el modelo inicial al arrancar la app
  useEffect(() => {
    const { code, compileNow } = useAppStore.getState()
    void compileNow(code)
  }, [])

  return (
    <div className="app">
      <Toolbar />
      <div className="app-body">
        <ChatPanel />
        <Viewport />
        <CodeEditor />
      </div>
    </div>
  )
}
