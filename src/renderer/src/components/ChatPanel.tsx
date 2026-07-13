/**
 * Panel de chat con Claude.
 * M1: placeholder visual. La integración real llega en el hito M4.
 */
export default function ChatPanel(): React.JSX.Element {
  return (
    <aside className="panel chat-panel">
      <div className="panel-header">Chat</div>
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
