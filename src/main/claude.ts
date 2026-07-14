/**
 * Proveedor de chat "API de Anthropic" (API key propia, solo main process).
 *
 * Loop agéntico manual por turno de usuario:
 *   petición → stream de Claude → si llama a update_model_code, el código se
 *   compila en el renderer (applyBridge) y el resultado (o el error con
 *   línea) vuelve como tool_result → Claude corrige o concluye. Máx. 8 vueltas.
 *
 * Se usa un loop manual y no el toolRunner del SDK porque la "ejecución" de la
 * tool es un round-trip entre procesos; un while explícito es más claro.
 */
import Anthropic from '@anthropic-ai/sdk'
import { app, type BrowserWindow } from 'electron'
import { IPC, type ChatSendPayload } from '@shared/types'
import {
  SYSTEM_PROMPT,
  TOOL_NAME,
  TOOL_DESCRIPTION,
  TOOL_PARAM_CODE_DESC,
  TOOL_PARAM_EXPLANATION_DESC,
  formatAppliedResult,
  formatUserTurn
} from './prompt'
import { applyCodeInRenderer } from './applyBridge'
import { getApiKey, getModel } from './settings'

const MAX_TOOL_TURNS = 8
const MAX_TOKENS = 64000

const UPDATE_MODEL_CODE_TOOL: Anthropic.Tool = {
  name: TOOL_NAME,
  description: TOOL_DESCRIPTION,
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      code: { type: 'string', description: TOOL_PARAM_CODE_DESC },
      explanation: { type: 'string', description: TOOL_PARAM_EXPLANATION_DESC }
    },
    required: ['code', 'explanation'],
    additionalProperties: false
  }
}

interface ToolInput {
  code: string
  explanation: string
}

/* ---- Estado del módulo (una conversación por sesión de app) ---- */

let client: Anthropic | null = null
let clientKey: string | null = null
let conversation: Anthropic.MessageParam[] = []
let currentAbort: AbortController | null = null

function getClient(): Anthropic {
  const key = getApiKey()
  if (!key) throw new Error('NO_API_KEY')
  if (!client || clientKey !== key) {
    client = new Anthropic({ apiKey: key })
    clientKey = key
  }
  return client
}

/** Comprueba una API key (la dada o la guardada) con una llamada gratuita. */
export async function testApiKey(key?: string): Promise<{ ok: boolean; error?: string }> {
  const candidate = key?.trim() || getApiKey()
  if (!candidate) return { ok: false, error: 'No hay ninguna API key' }
  try {
    await new Anthropic({ apiKey: candidate }).models.retrieve(getModel())
    return { ok: true }
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: 'API key inválida' }
    if (err instanceof Anthropic.APIConnectionError) return { ok: false, error: 'Sin conexión con la API de Anthropic' }
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export function cancelChat(): void {
  currentAbort?.abort()
}

/** Descarta el historial (p. ej. al abrir un proyecto). */
export function resetConversation(): void {
  conversation = []
}

function describeApiError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return 'API key inválida: revísala en Ajustes'
  if (err instanceof Anthropic.RateLimitError) return 'Límite de peticiones alcanzado: espera un momento y reintenta'
  if (err instanceof Anthropic.APIConnectionError) return 'Sin conexión con la API de Anthropic'
  if (err instanceof Anthropic.APIError) return `Error de la API (${err.status}): ${err.message}`
  return err instanceof Error ? err.message : String(err)
}

/**
 * Un turno de conversación completo (con sus vueltas de tool use).
 * Emite eventos chat:* al renderer durante el proceso; resuelve al terminar.
 */
export async function handleChatSend(win: BrowserWindow, payload: ChatSendPayload): Promise<void> {
  const send = (channel: string, ...args: unknown[]): void => {
    if (!win.isDestroyed()) win.webContents.send(channel, ...args)
  }

  let anthropic: Anthropic
  try {
    anthropic = getClient()
  } catch {
    send(IPC.CHAT_ERROR, { message: 'Configura tu API key de Anthropic en Ajustes para usar el chat' })
    return
  }

  currentAbort?.abort()
  const abort = new AbortController()
  currentAbort = abort

  conversation.push({ role: 'user', content: formatUserTurn(payload.currentCode, payload.text) })

  try {
    for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
      const stream = anthropic.messages.stream(
        {
          model: getModel(),
          max_tokens: MAX_TOKENS,
          thinking: { type: 'adaptive' },
          system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
          tools: [UPDATE_MODEL_CODE_TOOL],
          messages: conversation
        },
        { signal: abort.signal }
      )

      stream.on('text', (delta) => send(IPC.CHAT_DELTA, delta))
      const message = await stream.finalMessage()

      if (!app.isPackaged) {
        const u = message.usage
        console.log(
          `[claude/api] stop=${message.stop_reason} in=${u.input_tokens} out=${u.output_tokens} cache_read=${u.cache_read_input_tokens ?? 0} cache_write=${u.cache_creation_input_tokens ?? 0}`
        )
      }

      // El historial guarda el contenido completo (incluidos bloques thinking)
      conversation.push({ role: 'assistant', content: message.content })

      if (message.stop_reason === 'refusal') {
        send(IPC.CHAT_ERROR, { message: 'Claude ha rechazado la petición por motivos de seguridad' })
        return
      }
      if (message.stop_reason === 'max_tokens') {
        send(IPC.CHAT_ERROR, { message: 'Respuesta cortada por longitud máxima; reformula la petición' })
        return
      }
      if (message.stop_reason !== 'tool_use') {
        send(IPC.CHAT_DONE)
        return
      }

      // Ejecutar todas las tool calls y devolver TODOS los resultados en un solo mensaje
      const results: Anthropic.ToolResultBlockParam[] = []
      for (const block of message.content) {
        if (block.type !== 'tool_use') continue
        const input = block.input as ToolInput
        send(IPC.CHAT_TOOL_CALL, { explanation: input.explanation })
        const applied = await applyCodeInRenderer(win, input.code, input.explanation)
        const { text, isError } = formatAppliedResult(applied)
        results.push({ type: 'tool_result', tool_use_id: block.id, content: text, ...(isError && { is_error: true }) })
      }
      conversation.push({ role: 'user', content: results })
    }

    send(IPC.CHAT_ERROR, {
      message: `Detenido tras ${MAX_TOOL_TURNS} intentos de compilación sin éxito; revisa el código manualmente`
    })
  } catch (err) {
    trimIncompleteTurn()
    send(IPC.CHAT_ERROR, { message: abort.signal.aborted ? 'Petición cancelada' : describeApiError(err) })
  } finally {
    if (currentAbort === abort) currentAbort = null
  }
}

/** Elimina del historial los mensajes del turno fallido (hasta el último user "de verdad"). */
function trimIncompleteTurn(): void {
  // Un turno empieza con un mensaje user de texto; los tool_result también son user.
  for (let i = conversation.length - 1; i >= 0; i--) {
    const m = conversation[i]
    if (m.role === 'user' && typeof m.content === 'string') {
      conversation = conversation.slice(0, i)
      return
    }
  }
  conversation = []
}
