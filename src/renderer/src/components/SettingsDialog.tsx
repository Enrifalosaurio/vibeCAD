import { useEffect, useState } from 'react'
import { CLAUDE_MODELS, type ChatProviderType, type ClaudeModelId } from '@shared/types'
import { useAppStore } from '../store/appStore'

type TestState = { kind: 'idle' } | { kind: 'testing' } | { kind: 'ok' } | { kind: 'error'; message: string }

/**
 * Ajustes del chat: proveedor (API de Anthropic o Claude Code local) y
 * API key. La key viaja al main, se guarda cifrada con safeStorage y nunca
 * se puede volver a leer desde aquí.
 */
export default function SettingsDialog(): React.JSX.Element | null {
  const open = useAppStore((s) => s.settingsOpen)
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen)
  const [provider, setProviderState] = useState<ChatProviderType>('api')
  const [model, setModelState] = useState<ClaudeModelId>('claude-opus-4-8')
  const [key, setKey] = useState('')
  const [test, setTest] = useState<TestState>({ kind: 'idle' })
  const [saving, setSaving] = useState(false)

  // Cargar la configuración al abrir el diálogo
  useEffect(() => {
    if (!open) return
    void window.vibecad.getProvider().then(setProviderState)
    void window.vibecad.getModel().then(setModelState)
  }, [open])

  if (!open) return null

  const close = (): void => {
    setKey('')
    setTest({ kind: 'idle' })
    setSettingsOpen(false)
  }

  const selectProvider = (next: ChatProviderType): void => {
    setProviderState(next)
    setTest({ kind: 'idle' })
    void window.vibecad.setProvider(next) // se aplica al momento
  }

  const testKey = async (): Promise<void> => {
    setTest({ kind: 'testing' })
    const result = await window.vibecad.testApiKey(key.trim() || undefined)
    setTest(result.ok ? { kind: 'ok' } : { kind: 'error', message: result.error ?? 'Fallo desconocido' })
  }

  const save = async (): Promise<void> => {
    if (!key.trim()) {
      close()
      return
    }
    setSaving(true)
    try {
      await window.vibecad.setApiKey(key.trim())
      close()
    } catch (err) {
      setTest({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h2>Ajustes</h2>

        <label className="dialog-label">Proveedor de Claude</label>
        <label className="dialog-radio">
          <input
            type="radio"
            name="provider"
            checked={provider === 'api'}
            onChange={() => selectProvider('api')}
          />
          <span>
            <strong>API de Anthropic</strong> — usa tu API key (pago por token)
          </span>
        </label>
        <label className="dialog-radio">
          <input
            type="radio"
            name="provider"
            checked={provider === 'claude-code'}
            onChange={() => selectProvider('claude-code')}
          />
          <span>
            <strong>Claude Code local</strong> — usa la sesión de Claude Code de este equipo y los límites de tu
            suscripción (Pro/Max). Requiere haber iniciado sesión con <code>claude</code> en una terminal.
          </span>
        </label>

        {provider === 'api' && (
          <>
            <label className="dialog-label" htmlFor="model-select" style={{ marginTop: 14 }}>
              Modelo
            </label>
            <select
              id="model-select"
              className="dialog-input"
              value={model}
              onChange={(e) => {
                const next = e.target.value as ClaudeModelId
                setModelState(next)
                void window.vibecad.setModel(next) // se aplica al momento
              }}
            >
              {CLAUDE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <label className="dialog-label" htmlFor="api-key-input" style={{ marginTop: 14 }}>
              API key de Anthropic
            </label>
            <input
              id="api-key-input"
              className="dialog-input"
              type="password"
              placeholder="sk-ant-…"
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                setTest({ kind: 'idle' })
              }}
              autoFocus
            />
            <p className="dialog-hint">
              Se guarda cifrada en tu equipo (safeStorage) y solo se usa para llamar a la API de Anthropic. Consíguela
              en platform.claude.com. Dejar el campo vacío y pulsar «Probar» comprueba la clave ya guardada.
            </p>
            {test.kind === 'ok' && <p className="dialog-status ok">✓ La API key funciona</p>}
            {test.kind === 'error' && <p className="dialog-status error">✕ {test.message}</p>}
          </>
        )}
        {provider === 'claude-code' && (
          <p className="dialog-hint" style={{ marginTop: 12 }}>
            El chat compartirá los límites de uso de tu plan con Claude Code. Uso personal: esta modalidad depende de
            tu propia instalación de Claude Code con sesión iniciada.
          </p>
        )}

        <div className="dialog-buttons">
          {provider === 'api' && (
            <button className="dialog-button" onClick={testKey} disabled={test.kind === 'testing'}>
              {test.kind === 'testing' ? 'Probando…' : 'Probar'}
            </button>
          )}
          <div className="spacer" />
          <button className="dialog-button" onClick={close}>
            Cerrar
          </button>
          {provider === 'api' && (
            <button className="dialog-button primary" onClick={save} disabled={!key.trim() || saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
