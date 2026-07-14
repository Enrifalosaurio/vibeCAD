import { useEffect, useRef } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { monaco, MONACO_THEMES } from '../monaco/setup'
import { useAppStore } from '../store/appStore'

type IStandaloneCodeEditor = Parameters<OnMount>[0]

const MARKER_OWNER = 'vibecad'

/**
 * Editor Monaco del código del modelo.
 * - Escribir recompila con debounce (gestionado por el store).
 * - Los errores de compilación se muestran como markers en su línea.
 * - Cambios externos (Claude, undo, abrir archivo) se reflejan vía `value`.
 */
export default function CodeEditor(): React.JSX.Element {
  const code = useAppStore((s) => s.code)
  const theme = useAppStore((s) => s.theme)
  const compileError = useAppStore((s) => s.compileError)
  const setCode = useAppStore((s) => s.setCode)
  const editorRef = useRef<IStandaloneCodeEditor | null>(null)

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

  return (
    <aside className="panel editor-panel">
      <div className="panel-header">Código del modelo</div>
      <div className="editor-container">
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
            fontSize: 12.5,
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
