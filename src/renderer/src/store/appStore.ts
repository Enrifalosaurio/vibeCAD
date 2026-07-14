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

/** Origen de un cambio de código: decide el debounce de recompilado. */
export type CodeSource = 'user' | 'claude' | 'file'

function loadInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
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

  toggleTheme: () => void
  /** Actualiza el código y recompila (debounce según el origen del cambio). */
  setCode: (code: string, source?: CodeSource) => void
  /** Compila inmediatamente el código dado. */
  compileNow: (code: string) => Promise<void>
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let compileSeq = 0 // descarta resultados de compilaciones superadas por otra más reciente

export const useAppStore = create<AppState>((set, get) => ({
  theme: loadInitialTheme(),
  code: DEFAULT_MODEL_CODE,
  meshData: null,
  stats: null,
  compileError: null,
  isCompiling: false,

  toggleTheme: () => {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, theme)
    applyTheme(theme)
    set({ theme })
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
      set({ meshData: result.mesh, stats: result.stats, compileError: null, isCompiling: false })
    } else {
      console.error('[vibecad] error de compilación:', result.error.message, result.error.line ?? '')
      // Se conserva la última malla buena para no dejar el viewport vacío
      set({ compileError: result.error, isCompiling: false })
    }
  }
}))

// Aplica el tema inicial en cuanto se carga el store
applyTheme(useAppStore.getState().theme)
