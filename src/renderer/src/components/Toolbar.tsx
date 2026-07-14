import { useEffect } from 'react'
import { useAppStore } from '../store/appStore'

/**
 * Barra superior: undo/redo de versiones compiladas y toggle de tema.
 * Dentro de Monaco, Ctrl+Z es el undo nativo del editor (por pulsaciones);
 * fuera de él, Ctrl+Z/Ctrl+Y operan sobre el historial de versiones.
 */
export default function Toolbar(): React.JSX.Element {
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)
  const canUndo = useAppStore((s) => s.undoStack.length > 0)
  const canRedo = useAppStore((s) => s.redoStack.length > 0)
  const undo = useAppStore((s) => s.undo)
  const redo = useAppStore((s) => s.redo)
  const chatVisible = useAppStore((s) => s.chatVisible)
  const editorVisible = useAppStore((s) => s.editorVisible)
  const toggleChatPanel = useAppStore((s) => s.toggleChatPanel)
  const toggleEditorPanel = useAppStore((s) => s.toggleEditorPanel)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey)) return
      // Con el foco en el editor manda el undo nativo de Monaco
      if (e.target instanceof Element && e.target.closest('.editor-panel')) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        useAppStore.getState().undo()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        useAppStore.getState().redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="toolbar">
      <div className="brand">
        vibe<span className="brand-accent">CAD</span>
      </div>
      <div className="toolbar-group">
        <button
          className="icon-button"
          onClick={undo}
          disabled={!canUndo}
          title="Deshacer (versión compilada anterior) — Ctrl+Z"
        >
          ↶
        </button>
        <button
          className="icon-button"
          onClick={redo}
          disabled={!canRedo}
          title="Rehacer — Ctrl+Y"
        >
          ↷
        </button>
      </div>
      <div className="spacer" />
      <div className="toolbar-group">
        <button
          className={`icon-button${chatVisible ? ' active' : ''}`}
          onClick={toggleChatPanel}
          title={chatVisible ? 'Ocultar panel de chat' : 'Mostrar panel de chat'}
        >
          ✳
        </button>
        <button
          className={`icon-button${editorVisible ? ' active' : ''}`}
          onClick={toggleEditorPanel}
          title={editorVisible ? 'Ocultar editor de código' : 'Mostrar editor de código'}
        >
          ‹›
        </button>
      </div>
      <button
        className="icon-button"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      >
        {theme === 'dark' ? '☀' : '☾'}
      </button>
    </header>
  )
}
