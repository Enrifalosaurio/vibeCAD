import { create } from 'zustand'
import { DEFAULT_MODEL_CODE, type Theme } from '@shared/types'

const THEME_KEY = 'vibecad.theme'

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
  /** Código fuente del modelo — fuente única de verdad (M2 le añadirá compilación). */
  code: string
  toggleTheme: () => void
  setCode: (code: string) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: loadInitialTheme(),
  code: DEFAULT_MODEL_CODE,

  toggleTheme: () => {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, theme)
    applyTheme(theme)
    set({ theme })
  },

  setCode: (code) => set({ code })
}))

// Aplica el tema inicial en cuanto se carga el store
applyTheme(useAppStore.getState().theme)
