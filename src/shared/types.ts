/**
 * Contrato compartido entre main, preload y renderer.
 * Todo lo que cruza el puente IPC se tipa aquí.
 */

export type Theme = 'light' | 'dark'

export interface AppInfo {
  version: string
  /** Valor de process.platform ('linux' | 'darwin' | 'win32'…); string para no acoplar el renderer a los tipos de Node */
  platform: string
}

/** Modelo por defecto del proveedor API. */
export const CLAUDE_MODEL_ID = 'claude-opus-4-8'

/** Modelos seleccionables en Ajustes (solo aplican al proveedor API). */
export const CLAUDE_MODELS = [
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8 — el más capaz (por defecto)' },
  { id: 'claude-sonnet-5', label: 'Claude Sonnet 5 — equilibrio velocidad/calidad' },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 — rápido y económico' }
] as const

export type ClaudeModelId = (typeof CLAUDE_MODELS)[number]['id']

/**
 * Proveedor del chat:
 * - 'api': API de Anthropic con API key propia (pago por token).
 * - 'claude-code': Claude Agent SDK usando el login local de Claude Code
 *   (consume los límites de la suscripción Pro/Max del usuario).
 */
export type ChatProviderType = 'api' | 'claude-code'

/** Canales IPC. Usar siempre estas constantes, nunca strings sueltos. */
export const IPC = {
  APP_GET_INFO: 'app:get-info',
  // Chat con Claude
  CHAT_SEND: 'chat:send', // R→M invoke: inicia un turno del loop agéntico
  CHAT_CANCEL: 'chat:cancel', // R→M send: aborta el turno en curso
  CHAT_DELTA: 'chat:delta', // M→R evento: delta de texto en streaming
  CHAT_TOOL_CALL: 'chat:tool-call', // M→R evento: Claude va a aplicar código
  CHAT_DONE: 'chat:done', // M→R evento: turno terminado
  CHAT_ERROR: 'chat:error', // M→R evento: error o cancelación
  CHAT_APPLY_CODE: 'chat:apply-code', // M→R evento: compila este código y responde
  CHAT_APPLY_RESULT: 'chat:apply-result', // R→M invoke: resultado de la compilación
  // API key (safeStorage, solo main)
  APIKEY_SET: 'apikey:set',
  APIKEY_TEST: 'apikey:test',
  APIKEY_HAS: 'apikey:has',
  // Proveedor de chat
  PROVIDER_GET: 'provider:get',
  PROVIDER_SET: 'provider:set',
  // Modelo (proveedor API)
  MODEL_GET: 'model:get',
  MODEL_SET: 'model:set',
  // Archivos
  FILE_OPEN_PROJECT: 'file:open-project',
  FILE_SAVE_PROJECT: 'file:save-project',
  FILE_EXPORT_STL: 'file:export-stl',
  // Reinicia la conversación del main (al abrir un proyecto)
  CHAT_RESET: 'chat:reset'
} as const

/* ---- Proyecto .vibecad ---- */

export const PROJECT_FILE_VERSION = 1

/** Mensaje de chat serializado en el archivo de proyecto. */
export interface ProjectChatMessage {
  kind: 'user' | 'assistant' | 'tool'
  text: string
}

export interface ProjectFile {
  version: typeof PROJECT_FILE_VERSION
  /** Nombre visible (por defecto, el nombre del archivo sin extensión) */
  name: string
  code: string
  chat: ProjectChatMessage[]
  savedAt: string
}

export interface SaveProjectPayload {
  code: string
  chat: ProjectChatMessage[]
}

/* ---- Chat con Claude ---- */

export interface ChatSendPayload {
  /** Petición del usuario en lenguaje natural */
  text: string
  /** Código actual del modelo (puede haberse editado a mano desde el último turno) */
  currentCode: string
}

export interface ChatToolCallEvent {
  explanation: string
}

export interface ChatErrorEvent {
  message: string
}

/** Petición del main al renderer: aplicar y compilar el código propuesto por Claude. */
export interface ApplyCodeRequest {
  requestId: number
  code: string
  explanation: string
}

/** Resumen de compilación que vuelve a Claude como tool_result (sin la malla). */
export type AppliedResult =
  | { ok: true; stats: CompileStats }
  | { ok: false; error: CompileError }

export type ApplyCodeResult = { requestId: number } & AppliedResult

export interface ApiKeyTestResult {
  ok: boolean
  error?: string
}

/** API expuesta al renderer vía contextBridge como `window.vibecad`. */
export interface VibecadApi {
  getAppInfo: () => Promise<AppInfo>
  // Chat
  sendChat: (payload: ChatSendPayload) => Promise<void>
  cancelChat: () => void
  onChatDelta: (cb: (text: string) => void) => () => void
  onChatToolCall: (cb: (event: ChatToolCallEvent) => void) => () => void
  onChatDone: (cb: () => void) => () => void
  onChatError: (cb: (event: ChatErrorEvent) => void) => () => void
  // Round-trip de compilación main→renderer→main
  onApplyCode: (cb: (request: ApplyCodeRequest) => void) => () => void
  sendApplyResult: (result: ApplyCodeResult) => void
  // API key
  setApiKey: (key: string) => Promise<void>
  testApiKey: (key?: string) => Promise<ApiKeyTestResult>
  hasApiKey: () => Promise<boolean>
  // Proveedor de chat
  getProvider: () => Promise<ChatProviderType>
  setProvider: (provider: ChatProviderType) => Promise<void>
  // Modelo (proveedor API)
  getModel: () => Promise<ClaudeModelId>
  setModel: (model: ClaudeModelId) => Promise<void>
  // Archivos
  openProject: () => Promise<ProjectFile | null>
  saveProject: (payload: SaveProjectPayload) => Promise<{ name: string } | null>
  exportStl: (stl: ArrayBuffer) => Promise<boolean>
  resetChat: () => Promise<void>
}

/* ---- Compilación del modelo (worker CSG) ---- */

/** Malla triangular lista para renderizar o exportar. */
export interface MeshData {
  /** xyz intercalado, 3 floats por vértice */
  positions: Float32Array
  /** 3 índices por triángulo */
  indices: Uint32Array
}

export interface CompileStats {
  triangles: number
  vertices: number
  /** Duración de la evaluación + CSG en ms */
  ms: number
  /** Caja envolvente en mm */
  bbox: { min: [number, number, number]; max: [number, number, number] }
}

export interface CompileError {
  message: string
  /** Línea 1-based dentro del código del usuario, si se pudo mapear */
  line?: number
  column?: number
}

export type CompileResult =
  | { ok: true; mesh: MeshData; stats: CompileStats }
  | { ok: false; error: CompileError }

/** Código de modelo por defecto que se muestra al arrancar. */
export const DEFAULT_MODEL_CODE = `// vibeCAD — modelo paramétrico (unidades: mm, eje Z hacia arriba)
const base = box(60, 40, 10);
const hole = cylinder(5, 20);
const pieza = difference(base, hole.translate(20, 10, 0));
render(pieza.union(sphere(8).translate(-20, 0, 10)));
`
