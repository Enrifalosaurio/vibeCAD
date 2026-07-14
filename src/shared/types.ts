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
