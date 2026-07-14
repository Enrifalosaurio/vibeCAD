/**
 * Proveedor de chat "Claude Code local" (Claude Agent SDK).
 *
 * Usa las credenciales del Claude Code instalado en la máquina del usuario
 * (login de su suscripción Pro/Max): el consumo sale de los límites de su
 * plan, no de tokens de API. Pensado para uso personal — Anthropic no permite
 * ofrecer login de claude.ai en productos de terceros sin aprobación previa.
 *
 * El SDK ejecuta el loop agéntico; nuestra tool update_model_code se expone
 * como servidor MCP en proceso y reutiliza el mismo puente de compilación
 * (applyBridge) que el proveedor de API, así que el flujo de auto-corrección
 * es idéntico. Todas las herramientas integradas de Claude Code (Bash, Read,
 * Write…) quedan bloqueadas: este agente solo puede editar el modelo.
 */
import { query, tool, createSdkMcpServer, type Options, type SDKMessage } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { app, type BrowserWindow } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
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

const MCP_SERVER_NAME = 'vibecad'
const MCP_TOOL_ID = `mcp__${MCP_SERVER_NAME}__${TOOL_NAME}`
const MAX_TURNS = 16

let currentAbort: AbortController | null = null
let sessionId: string | null = null // continuidad de la conversación entre turnos

export function cancelChat(): void {
  currentAbort?.abort()
}

/** Descarta la sesión en curso (p. ej. al abrir un proyecto). */
export function resetConversation(): void {
  sessionId = null
}

/** Directorio de trabajo vacío: el agente no debe ver ficheros del usuario. */
function sandboxCwd(): string {
  const dir = join(app.getPath('userData'), 'claude-sandbox')
  mkdirSync(dir, { recursive: true })
  return dir
}

/** Entorno sin credenciales de API: fuerza el login de la suscripción. */
function subscriptionEnv(): Record<string, string | undefined> {
  const env = { ...process.env }
  delete env.ANTHROPIC_API_KEY
  delete env.ANTHROPIC_AUTH_TOKEN
  return env
}

function describeError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err)
  if (/login|logged in|authentication|credential|OAuth/i.test(message)) {
    return 'No hay sesión de Claude Code: ejecuta `claude` en una terminal e inicia sesión con tu cuenta'
  }
  return `Error de Claude Code: ${message}`
}

export async function handleChatSend(win: BrowserWindow, payload: ChatSendPayload): Promise<void> {
  const send = (channel: string, ...args: unknown[]): void => {
    if (!win.isDestroyed()) win.webContents.send(channel, ...args)
  }

  currentAbort?.abort()
  const abort = new AbortController()
  currentAbort = abort

  const updateModelCode = tool(
    TOOL_NAME,
    TOOL_DESCRIPTION,
    {
      code: z.string().describe(TOOL_PARAM_CODE_DESC),
      explanation: z.string().describe(TOOL_PARAM_EXPLANATION_DESC)
    },
    async ({ code, explanation }) => {
      send(IPC.CHAT_TOOL_CALL, { explanation })
      const applied = await applyCodeInRenderer(win, code, explanation)
      const { text, isError } = formatAppliedResult(applied)
      return { content: [{ type: 'text', text }], isError }
    }
  )

  const options: Options = {
    systemPrompt: SYSTEM_PROMPT,
    mcpServers: {
      [MCP_SERVER_NAME]: createSdkMcpServer({ name: MCP_SERVER_NAME, tools: [updateModelCode] })
    },
    // Solo nuestra tool: nada de Bash/Read/Write ni acceso al sistema del usuario
    allowedTools: [MCP_TOOL_ID],
    canUseTool: async (toolName, input) =>
      toolName === MCP_TOOL_ID
        ? { behavior: 'allow', updatedInput: input }
        : { behavior: 'deny', message: 'Herramienta no disponible en vibeCAD' },
    settingSources: [], // no cargar CLAUDE.md/skills/config del usuario
    cwd: sandboxCwd(),
    env: subscriptionEnv(),
    includePartialMessages: true, // streaming token a token
    maxTurns: MAX_TURNS,
    abortController: abort,
    ...(sessionId ? { resume: sessionId } : {})
  }

  try {
    const q = query({ prompt: formatUserTurn(payload.currentCode, payload.text), options })

    for await (const message of q as AsyncIterable<SDKMessage>) {
      switch (message.type) {
        case 'system':
          if (message.subtype === 'init') sessionId = message.session_id
          break
        case 'stream_event': {
          // Solo el hilo principal (sin subagentes) y solo deltas de texto
          if (message.parent_tool_use_id) break
          const event = message.event
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            send(IPC.CHAT_DELTA, event.delta.text)
          }
          break
        }
        case 'result':
          if (!app.isPackaged) {
            console.log(`[claude/code] subtype=${message.subtype} turns=${message.num_turns}`)
          }
          if (message.subtype === 'success') {
            send(IPC.CHAT_DONE)
          } else if (message.subtype === 'error_max_turns') {
            send(IPC.CHAT_ERROR, { message: 'Detenido tras demasiados intentos; revisa el código manualmente' })
          } else {
            send(IPC.CHAT_ERROR, { message: 'Claude Code terminó con un error; reintenta la petición' })
          }
          break
      }
    }
  } catch (err) {
    send(IPC.CHAT_ERROR, { message: abort.signal.aborted ? 'Petición cancelada' : describeError(err) })
  } finally {
    if (currentAbort === abort) currentAbort = null
  }
}
