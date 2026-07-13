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

/** Canales IPC. Usar siempre estas constantes, nunca strings sueltos. */
export const IPC = {
  APP_GET_INFO: 'app:get-info'
} as const

/** API expuesta al renderer vía contextBridge como `window.vibecad`. */
export interface VibecadApi {
  getAppInfo: () => Promise<AppInfo>
}

/** Código de modelo por defecto que se muestra al arrancar. */
export const DEFAULT_MODEL_CODE = `// vibeCAD — modelo paramétrico (unidades: mm, eje Z hacia arriba)
const base = box(60, 40, 10);
const hole = cylinder(5, 20);
const pieza = difference(base, hole.translate(20, 10, 0));
render(pieza.union(sphere(8).translate(-20, 0, 10)));
`
