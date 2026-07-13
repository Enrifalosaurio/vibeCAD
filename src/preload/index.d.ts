import type { VibecadApi } from '../shared/types'

declare global {
  interface Window {
    vibecad: VibecadApi
  }
}

export {}
