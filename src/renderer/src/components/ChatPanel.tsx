import { useEffect, useRef, useState } from 'react'
import { useAppStore, type ChatItem } from '../store/appStore'

function ChatItemView({ item }: { item: ChatItem }): React.JSX.Element | null {
  switch (item.kind) {
    case 'user':
      return <div className="chat-bubble chat-bubble-user">{item.text}</div>
    case 'assistant':
      if (!item.text) return null
      return (
        <div className="chat-bubble chat-bubble-assistant">
          {item.text}
          {item.streaming && <span className="chat-caret" />}
        </div>
      )
    case 'tool':
      return <div className="chat-tool-chip">⚙ {item.explanation}</div>
    case 'error':
      return <div className="chat-error">{item.message}</div>
  }
}

/**
 * Chat con Claude: streaming token a token, chips cuando aplica código
 * al modelo y errores inline. La conversación vive en el store; el loop
 * agéntico corre en el main process.
 */
export default function ChatPanel(): React.JSX.Element {
  const chatItems = useAppStore((s) => s.chatItems)
  const chatBusy = useAppStore((s) => s.chatBusy)
  const sendChat = useAppStore((s) => s.sendChat)
  const cancelChat = useAppStore((s) => s.cancelChat)
  const toggleChatPanel = useAppStore((s) => s.toggleChatPanel)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)

  const [draft, setDraft] = useState('')
  const messagesRef = useRef<HTMLDivElement | null>(null)

  // Autoscroll al fondo cuando llegan mensajes o deltas
  useEffect(() => {
    const el = messagesRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [chatItems])

  const submit = (): void => {
    const text = draft.trim()
    if (!text || chatBusy) return
    setDraft('')
    void sendChat(text)
  }

  const lastItem = chatItems[chatItems.length - 1]
  const showThinking = chatBusy && !(lastItem?.kind === 'assistant' && lastItem.streaming)

  return (
    <aside className="panel chat-panel">
      <div className="panel-header">
        <span>Chat</span>
        <div className="spacer" />
        <div className="header-controls">
          <button className="mini-button" onClick={() => setSettingsOpen(true)} title="Ajustes (API key)">
            ⚙
          </button>
          <button className="mini-button" onClick={toggleChatPanel} title="Ocultar chat">
            ✕
          </button>
        </div>
      </div>

      <div className="chat-messages" ref={messagesRef}>
        {chatItems.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">✳</div>
            <p>Describe la pieza que quieres crear o el cambio que necesitas, y Claude escribirá el modelo.</p>
            <p style={{ fontSize: 12 }}>«una escuadra de 50×50 con taladros M4»</p>
          </div>
        ) : (
          chatItems.map((item) => <ChatItemView key={item.id} item={item} />)
        )}
        {showThinking && <div className="chat-thinking">Claude está pensando…</div>}
      </div>

      <div className="chat-input-row">
        <textarea
          className="chat-input"
          rows={2}
          placeholder="Pídele algo a Claude…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          disabled={chatBusy}
        />
        {chatBusy ? (
          <button className="chat-send-button chat-stop" onClick={cancelChat} title="Cancelar">
            ■
          </button>
        ) : (
          <button className="chat-send-button" onClick={submit} disabled={!draft.trim()} title="Enviar (Enter)">
            ↑
          </button>
        )}
      </div>
    </aside>
  )
}
