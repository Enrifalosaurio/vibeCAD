import { useAppStore } from '../store/appStore'

export default function Toolbar(): React.JSX.Element {
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)

  return (
    <header className="toolbar">
      <div className="brand">
        vibe<span className="brand-accent">CAD</span>
      </div>
      <div className="spacer" />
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
