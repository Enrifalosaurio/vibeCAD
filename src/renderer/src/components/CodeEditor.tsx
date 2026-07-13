import { useAppStore } from '../store/appStore'

/**
 * Editor de código del modelo.
 * M1: vista de solo lectura. Monaco con edición en vivo llega en el hito M3.
 */
export default function CodeEditor(): React.JSX.Element {
  const code = useAppStore((s) => s.code)

  return (
    <aside className="panel editor-panel">
      <div className="panel-header">Código del modelo</div>
      <pre className="code-view">{code}</pre>
    </aside>
  )
}
