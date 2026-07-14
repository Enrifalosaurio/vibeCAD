import { useAppStore } from '../store/appStore'

/**
 * Panel de chat con Claude.
 * Placeholder visual hasta el hito M4 (integración real).
 */
export default function ChatPanel(): React.JSX.Element {
  const toggleChatPanel = useAppStore((s) => s.toggleChatPanel)

  return (
    <aside className="panel chat-panel">
      <div className="panel-header">
        <span>Chat</span>
        <div className="spacer" />
        <div className="header-controls">
          <button className="mini-button" onClick={toggleChatPanel} title="Ocultar chat">
            ✕
          </button>
        </div>
      </div>
      <div className="chat-messages">
        <div className="chat-empty">
          <div className="chat-empty-icon">✳</div>
          <p>Describe la pieza que quieres crear y Claude escribirá el modelo por ti.</p>
          <p style={{ fontSize: 12 }}>(disponible en el hito M4)</p>
        </div>
      </div>
      <div className="chat-input-row">
        <textarea className="chat-input" rows={1} placeholder="Pídele algo a Claude…" disabled />
      </div>
    </aside>
  )
}
