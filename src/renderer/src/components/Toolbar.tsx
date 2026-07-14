import { useEffect } from 'react'
import { useAppStore } from '../store/appStore'

/**
 * Barra superior: archivos (abrir/guardar/exportar), undo/redo de versiones
 * compiladas, toggles de paneles y tema.
 * Atajos: Ctrl+O abrir · Ctrl+S guardar · Ctrl+E exportar STL · Ctrl+Z/Y
 * (fuera de Monaco) historial de versiones.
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
  const hasMesh = useAppStore((s) => s.meshData !== null)
  const openProject = useAppStore((s) => s.openProject)
  const saveProject = useAppStore((s) => s.saveProject)
  const exportStl = useAppStore((s) => s.exportStl)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      const state = useAppStore.getState()

      // Atajos de archivo: funcionan también con el foco en el editor
      if (key === 'o') {
        e.preventDefault()
        void state.openProject()
        return
      }
      if (key === 's') {
        e.preventDefault()
        void state.saveProject()
        return
      }
      if (key === 'e') {
        e.preventDefault()
        void state.exportStl()
        return
      }

      // Con el foco en el editor manda el undo nativo de Monaco
      if (e.target instanceof Element && e.target.closest('.editor-panel')) return
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        state.undo()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        state.redo()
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
        <button className="icon-button" onClick={() => void openProject()} title="Abrir proyecto — Ctrl+O">
          📂
        </button>
        <button className="icon-button" onClick={() => void saveProject()} title="Guardar proyecto — Ctrl+S">
          💾
        </button>
        <button
          className="icon-button"
          onClick={() => void exportStl()}
          disabled={!hasMesh}
          title="Exportar STL para impresión 3D — Ctrl+E"
        >
          ⬇
        </button>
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
        <button className="icon-button" onClick={redo} disabled={!canRedo} title="Rehacer — Ctrl+Y">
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
