import { useEffect } from 'react'
import { Group, Panel, Separator, type Layout } from 'react-resizable-panels'
import Toolbar from './components/Toolbar'
import ChatPanel from './components/ChatPanel'
import Viewport from './components/Viewport'
import CodeEditor from './components/CodeEditor'
import SettingsDialog from './components/SettingsDialog'
import { initChatBridge } from './chatBridge'
import { useAppStore } from './store/appStore'

const LAYOUT_KEY = 'vibecad.layout'

function loadLayout(): Layout | undefined {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY)
    return raw ? (JSON.parse(raw) as Layout) : undefined
  } catch {
    return undefined
  }
}

function saveLayout(layout: Layout): void {
  // Se fusiona con lo guardado para no perder el tamaño de un panel oculto
  localStorage.setItem(LAYOUT_KEY, JSON.stringify({ ...loadLayout(), ...layout }))
}

export default function App(): React.JSX.Element {
  const chatVisible = useAppStore((s) => s.chatVisible)
  const editorVisible = useAppStore((s) => s.editorVisible)

  // Compila el modelo inicial y conecta los eventos del chat al arrancar
  useEffect(() => {
    const { code, compileNow } = useAppStore.getState()
    void compileNow(code)
    return initChatBridge()
  }, [])

  return (
    <div className="app">
      <Toolbar />
      <div className="app-body">
        <Group
          id="main"
          orientation="horizontal"
          className="panel-group"
          defaultLayout={loadLayout()}
          onLayoutChanged={saveLayout}
        >
          {chatVisible && (
            <>
              <Panel id="chat" defaultSize="22%" minSize="14%" maxSize="45%" className="panel-host">
                <ChatPanel />
              </Panel>
              <Separator className="resize-handle" />
            </>
          )}
          <Panel id="viewport" minSize="25%" className="panel-host">
            <Viewport />
          </Panel>
          {editorVisible && (
            <>
              <Separator className="resize-handle" />
              <Panel id="editor" defaultSize="30%" minSize="16%" maxSize="60%" className="panel-host">
                <CodeEditor />
              </Panel>
            </>
          )}
        </Group>
      </div>
      <SettingsDialog />
    </div>
  )
}
