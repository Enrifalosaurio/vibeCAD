import Toolbar from './components/Toolbar'
import ChatPanel from './components/ChatPanel'
import Viewport from './components/Viewport'
import CodeEditor from './components/CodeEditor'

export default function App(): React.JSX.Element {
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
