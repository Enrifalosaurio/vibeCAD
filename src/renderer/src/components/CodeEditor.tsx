import { useEffect, useRef } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { monaco, MONACO_THEMES } from '../monaco/setup'
import { EDITOR_FONT_DEFAULT, useAppStore } from '../store/appStore'

type IStandaloneCodeEditor = Parameters<OnMount>[0]

const MARKER_OWNER = 'vibecad'

/**
 * Editor Monaco del código del modelo.
 * - Escribir recompila con debounce (gestionado por el store).
 * - Los errores de compilación se muestran como markers en su línea.
 * - Cambios externos (Claude, undo, abrir archivo) se reflejan vía `value`.
 * - Zoom con los botones A−/A+ o Ctrl+rueda (persistido).
 */
export default function CodeEditor(): React.JSX.Element {
  const code = useAppStore((s) => s.code)
  const theme = useAppStore((s) => s.theme)
  const compileError = useAppStore((s) => s.compileError)
  const setCode = useAppStore((s) => s.setCode)
  const fontSize = useAppStore((s) => s.editorFontSize)
  const adjustEditorFont = useAppStore((s) => s.adjustEditorFont)
  const toggleEditorPanel = useAppStore((s) => s.toggleEditorPanel)
  const editorRef = useRef<IStandaloneCodeEditor | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor
  }

  // Traduce el error de compilación a un marker sobre su línea
  useEffect(() => {
    const model = editorRef.current?.getModel()
    if (!model) return
    if (compileError?.line !== undefined && compileError.line <= model.getLineCount()) {
      const line = compileError.line
      monaco.editor.setModelMarkers(model, MARKER_OWNER, [
        {
          severity: monaco.MarkerSeverity.Error,
          message: compileError.message,
          startLineNumber: line,
          startColumn: 1,
          endLineNumber: line,
          endColumn: model.getLineMaxColumn(line)
        }
      ])
    } else {
      monaco.editor.setModelMarkers(model, MARKER_OWNER, [])
    }
  }, [compileError])

  // Ctrl+rueda sobre el editor = zoom (listener nativo para poder preventDefault)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent): void => {
      if (!e.ctrlKey) return
      e.preventDefault()
      useAppStore.getState().adjustEditorFont(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  return (
    <aside className="panel editor-panel">
      <div className="panel-header">
        <span>Código del modelo</span>
        <div className="spacer" />
        <div className="header-controls">
          <button className="mini-button" onClick={() => adjustEditorFont(-1)} title="Reducir texto (Ctrl+rueda)">
            A−
          </button>
          <button
            className="mini-button"
            onClick={() => adjustEditorFont('reset')}
            title="Restablecer tamaño de texto"
          >
            {fontSize === EDITOR_FONT_DEFAULT ? 'A' : `${Math.round(fontSize)}px`}
          </button>
          <button className="mini-button" onClick={() => adjustEditorFont(1)} title="Aumentar texto (Ctrl+rueda)">
            A+
          </button>
          <button className="mini-button" onClick={toggleEditorPanel} title="Ocultar editor">
            ✕
          </button>
        </div>
      </div>
      <div className="editor-container" ref={containerRef}>
        <Editor
          language="javascript"
          value={code}
          theme={MONACO_THEMES[theme]}
          onMount={handleMount}
          onChange={(value) => {
            if (value !== undefined) setCode(value, 'user')
          }}
          options={{
            minimap: { enabled: false },
            fontSize,
            lineNumbersMinChars: 3,
            folding: false,
            scrollBeyondLastLine: false,
            renderLineHighlight: 'line',
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'off',
            scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
            padding: { top: 10 }
          }}
        />
      </div>
    </aside>
  )
}
