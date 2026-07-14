import { create } from 'zustand'
import {
  DEFAULT_MODEL_CODE,
  type CompileError,
  type CompileStats,
  type MeshData,
  type Theme
} from '@shared/types'
import { compiler } from '../engine/compiler'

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

  toggleTheme: () => void
  toggleChatPanel: () => void
  toggleEditorPanel: () => void
  /** Ajusta el zoom del editor en pasos (+1/−1) o restablece con 'reset'. */
  adjustEditorFont: (delta: number | 'reset') => void
  /** Actualiza el código y recompila (debounce según el origen del cambio). */
  setCode: (code: string, source?: CodeSource) => void
  /** Compila inmediatamente el código dado. */
  compileNow: (code: string) => Promise<void>
  undo: () => void
  redo: () => void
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
    if (seq !== compileSeq) return // hay una compilación más reciente en curso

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
    } else {
      restoring = false
      console.error('[vibecad] error de compilación:', result.error.message, result.error.line ?? '')
      // Se conserva la última malla buena para no dejar el viewport vacío
      set({ compileError: result.error, isCompiling: false })
    }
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
  }
}))

// Aplica el tema inicial en cuanto se carga el store
applyTheme(useAppStore.getState().theme)
