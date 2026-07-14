import { create } from 'zustand'
import {
  DEFAULT_MODEL_CODE,
  type AppliedResult,
  type CompileError,
  type CompileStats,
  type MeshData,
  type ProjectChatMessage,
  type Theme
} from '@shared/types'
import { compiler } from '../engine/compiler'
import { meshToBinaryStl } from '../engine/stl'

const THEME_KEY = 'vibecad.theme'
const USER_EDIT_DEBOUNCE_MS = 400
const UNDO_STACK_LIMIT = 100

/** Origen de un cambio de código: decide el debounce de recompilado. */
export type CodeSource = 'user' | 'claude' | 'file'

/** Versión del modelo que compiló con éxito en algún momento. */
export interface CodeSnapshot {
  code: string
  ts: number
}

/** Elemento visual de la conversación del chat. */
export type ChatItem =
  | { id: number; kind: 'user'; text: string }
  | { id: number; kind: 'assistant'; text: string; streaming: boolean }
  | { id: number; kind: 'tool'; explanation: string }
  | { id: number; kind: 'error'; message: string }

function loadInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

/* ---- Preferencias de UI persistidas (paneles y zoom del editor) ---- */

const UI_PREFS_KEY = 'vibecad.ui'
export const EDITOR_FONT_DEFAULT = 12.5
export const EDITOR_FONT_MIN = 9
export const EDITOR_FONT_MAX = 28

interface UiPrefs {
  chatVisible: boolean
  editorVisible: boolean
  editorFontSize: number
}

function loadUiPrefs(): UiPrefs {
  const defaults: UiPrefs = { chatVisible: true, editorVisible: true, editorFontSize: EDITOR_FONT_DEFAULT }
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY)
    if (!raw) return defaults
    const saved = JSON.parse(raw) as Partial<UiPrefs>
    return {
      chatVisible: saved.chatVisible !== false,
      editorVisible: saved.editorVisible !== false,
      editorFontSize:
        typeof saved.editorFontSize === 'number'
          ? Math.min(EDITOR_FONT_MAX, Math.max(EDITOR_FONT_MIN, saved.editorFontSize))
          : defaults.editorFontSize
    }
  } catch {
    return defaults
  }
}

function saveUiPrefs(state: Pick<AppState, 'chatVisible' | 'editorVisible' | 'editorFontSize'>): void {
  localStorage.setItem(
    UI_PREFS_KEY,
    JSON.stringify({
      chatVisible: state.chatVisible,
      editorVisible: state.editorVisible,
      editorFontSize: state.editorFontSize
    })
  )
}

interface AppState {
  theme: Theme
  /** Código fuente del modelo — fuente única de verdad. */
  code: string
  /** Última malla compilada con éxito (se conserva aunque el código actual falle). */
  meshData: MeshData | null
  stats: CompileStats | null
  compileError: CompileError | null
  isCompiling: boolean
  /** Versiones compiladas anteriores a la actual (la actual no está en el stack). */
  undoStack: CodeSnapshot[]
  redoStack: CodeSnapshot[]
  /** Visibilidad de los paneles laterales (persistida). */
  chatVisible: boolean
  editorVisible: boolean
  /** Tamaño de fuente del editor en px (persistido; zoom con botones o Ctrl+rueda). */
  editorFontSize: number

  /** Conversación mostrada en el panel de chat. */
  chatItems: ChatItem[]
  /** Hay un turno de Claude en curso. */
  chatBusy: boolean
  /** Diálogo de ajustes (API key) abierto. */
  settingsOpen: boolean

  toggleTheme: () => void
  toggleChatPanel: () => void
  toggleEditorPanel: () => void
  /** Ajusta el zoom del editor en pasos (+1/−1) o restablece con 'reset'. */
  adjustEditorFont: (delta: number | 'reset') => void
  /** Actualiza el código y recompila (debounce según el origen del cambio). */
  setCode: (code: string, source?: CodeSource) => void
  /** Compila inmediatamente el código dado y devuelve el resumen (para Claude). */
  compileNow: (code: string) => Promise<AppliedResult>
  undo: () => void
  redo: () => void

  /* Chat (los handlers chat* los invoca chatBridge con eventos del main) */
  sendChat: (text: string) => Promise<void>
  cancelChat: () => void
  applyClaudeCode: (code: string) => Promise<AppliedResult>
  chatDeltaReceived: (delta: string) => void
  chatToolCallReceived: (explanation: string) => void
  chatFinished: () => void
  chatFailed: (message: string) => void
  setSettingsOpen: (open: boolean) => void

  /* Archivos */
  saveProject: () => Promise<void>
  openProject: () => Promise<void>
  exportStl: () => Promise<void>
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let compileSeq = 0 // descarta resultados de compilaciones superadas por otra más reciente
let lastGoodCode: string | null = null // versión compilada actual (cabeza implícita del historial)
let restoring = false // true mientras se aplica un undo/redo: no crear entradas nuevas

export const useAppStore = create<AppState>((set, get) => ({
  theme: loadInitialTheme(),
  code: DEFAULT_MODEL_CODE,
  meshData: null,
  stats: null,
  compileError: null,
  isCompiling: false,
  undoStack: [],
  redoStack: [],
  chatItems: [],
  chatBusy: false,
  settingsOpen: false,
  ...loadUiPrefs(),

  toggleTheme: () => {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, theme)
    applyTheme(theme)
    set({ theme })
  },

  toggleChatPanel: () => {
    set((s) => ({ chatVisible: !s.chatVisible }))
    saveUiPrefs(get())
  },

  toggleEditorPanel: () => {
    set((s) => ({ editorVisible: !s.editorVisible }))
    saveUiPrefs(get())
  },

  adjustEditorFont: (delta) => {
    set((s) => ({
      editorFontSize:
        delta === 'reset'
          ? EDITOR_FONT_DEFAULT
          : Math.min(EDITOR_FONT_MAX, Math.max(EDITOR_FONT_MIN, s.editorFontSize + delta))
    }))
    saveUiPrefs(get())
  },

  setCode: (code, source = 'user') => {
    set({ code })
    clearTimeout(debounceTimer)
    if (source === 'user') {
      debounceTimer = setTimeout(() => void get().compileNow(code), USER_EDIT_DEBOUNCE_MS)
    } else {
      void get().compileNow(code)
    }
  },

  compileNow: async (code) => {
    const seq = ++compileSeq
    set({ isCompiling: true })
    const result = await compiler.compile(code)
    if (seq !== compileSeq) {
      // Hay una compilación más reciente en curso; este resultado ya no aplica a la UI
      return result.ok ? { ok: true, stats: result.stats } : { ok: false, error: result.error }
    }

    if (result.ok) {
      if (import.meta.env.DEV) {
        console.log(`[vibecad] compilado: ${result.stats.triangles} triángulos en ${result.stats.ms} ms`)
      }
      // Historial: la versión buena anterior pasa al stack de undo
      if (!restoring && lastGoodCode !== null && lastGoodCode !== code) {
        set((s) => ({
          undoStack: [...s.undoStack, { code: lastGoodCode as string, ts: Date.now() }].slice(-UNDO_STACK_LIMIT),
          redoStack: []
        }))
      }
      lastGoodCode = code
      restoring = false
      set({ meshData: result.mesh, stats: result.stats, compileError: null, isCompiling: false })
      return { ok: true, stats: result.stats }
    }

    restoring = false
    console.error('[vibecad] error de compilación:', result.error.message, result.error.line ?? '')
    // Se conserva la última malla buena para no dejar el viewport vacío
    set({ compileError: result.error, isCompiling: false })
    return { ok: false, error: result.error }
  },

  undo: () => {
    const { undoStack, redoStack, setCode } = get()
    const prev = undoStack[undoStack.length - 1]
    if (!prev || lastGoodCode === null) return
    set({
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, { code: lastGoodCode, ts: Date.now() }]
    })
    restoring = true
    setCode(prev.code, 'file')
  },

  redo: () => {
    const { undoStack, redoStack, setCode } = get()
    const next = redoStack[redoStack.length - 1]
    if (!next || lastGoodCode === null) return
    set({
      redoStack: redoStack.slice(0, -1),
      undoStack: [...undoStack, { code: lastGoodCode, ts: Date.now() }]
    })
    restoring = true
    setCode(next.code, 'file')
  },

  /* ---- Chat con Claude ---- */

  sendChat: async (text) => {
    const trimmed = text.trim()
    if (!trimmed || get().chatBusy) return
    // El modo API necesita key; el modo Claude Code usa el login local
    const provider = await window.vibecad.getProvider()
    if (provider === 'api' && !(await window.vibecad.hasApiKey())) {
      set({ settingsOpen: true })
      return
    }
    set((s) => ({
      chatItems: [...s.chatItems, { id: ++chatItemSeq, kind: 'user', text: trimmed }],
      chatBusy: true
    }))
    // El main emite eventos chat:* durante el turno; chatBridge los enruta aquí
    void window.vibecad.sendChat({ text: trimmed, currentCode: get().code })
  },

  cancelChat: () => {
    if (get().chatBusy) window.vibecad.cancelChat()
  },

  applyClaudeCode: async (code) => {
    set({ code })
    clearTimeout(debounceTimer)
    return get().compileNow(code)
  },

  chatDeltaReceived: (delta) => {
    set((s) => {
      const last = s.chatItems[s.chatItems.length - 1]
      if (last?.kind === 'assistant' && last.streaming) {
        return {
          chatItems: [...s.chatItems.slice(0, -1), { ...last, text: last.text + delta }]
        }
      }
      return {
        chatItems: [...s.chatItems, { id: ++chatItemSeq, kind: 'assistant', text: delta, streaming: true }]
      }
    })
  },

  chatToolCallReceived: (explanation) => {
    set((s) => ({
      chatItems: [
        ...closeStreaming(s.chatItems),
        { id: ++chatItemSeq, kind: 'tool', explanation }
      ]
    }))
  },

  chatFinished: () => {
    set((s) => ({ chatItems: closeStreaming(s.chatItems), chatBusy: false }))
  },

  chatFailed: (message) => {
    set((s) => ({
      chatItems: [...closeStreaming(s.chatItems), { id: ++chatItemSeq, kind: 'error', message }],
      chatBusy: false
    }))
  },

  setSettingsOpen: (open) => set({ settingsOpen: open }),

  /* ---- Archivos ---- */

  saveProject: async () => {
    const { code, chatItems } = get()
    const saved = await window.vibecad.saveProject({ code, chat: serializeChat(chatItems) })
    if (saved) document.title = `vibeCAD — ${saved.name}`
  },

  openProject: async () => {
    const project = await window.vibecad.openProject()
    if (!project) return
    // La conversación del main se reinicia: el próximo turno parte del código cargado
    await window.vibecad.resetChat()
    set({ chatItems: deserializeChat(project.chat), chatBusy: false })
    get().setCode(project.code, 'file')
    document.title = `vibeCAD — ${project.name}`
  },

  exportStl: async () => {
    const { meshData } = get()
    if (!meshData) return
    await window.vibecad.exportStl(meshToBinaryStl(meshData))
  }
}))

let chatItemSeq = 0

/** Cierra el streaming del último mensaje del asistente, si lo hay. */
function closeStreaming(items: ChatItem[]): ChatItem[] {
  const last = items[items.length - 1]
  if (last?.kind === 'assistant' && last.streaming) {
    return [...items.slice(0, -1), { ...last, streaming: false }]
  }
  return items
}

/** Conversación → formato del archivo .vibecad (los errores no se guardan). */
function serializeChat(items: ChatItem[]): ProjectChatMessage[] {
  const out: ProjectChatMessage[] = []
  for (const item of items) {
    if (item.kind === 'user' || item.kind === 'assistant') out.push({ kind: item.kind, text: item.text })
    else if (item.kind === 'tool') out.push({ kind: 'tool', text: item.explanation })
  }
  return out
}

function deserializeChat(chat: ProjectChatMessage[]): ChatItem[] {
  return chat.map((m) =>
    m.kind === 'tool'
      ? { id: ++chatItemSeq, kind: 'tool' as const, explanation: m.text }
      : m.kind === 'assistant'
        ? { id: ++chatItemSeq, kind: 'assistant' as const, text: m.text, streaming: false }
        : { id: ++chatItemSeq, kind: 'user' as const, text: m.text }
  )
}

// Aplica el tema inicial en cuanto se carga el store
applyTheme(useAppStore.getState().theme)
