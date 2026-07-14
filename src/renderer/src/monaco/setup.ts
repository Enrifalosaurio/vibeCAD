/**
 * Configuración de Monaco para app de escritorio:
 * - Bundle local (loader.config({ monaco })): sin CDN, funciona offline y bajo CSP.
 * - Workers ESM servidos por vite (editor + typescript, que también valida JS).
 * - Temas acordes a theme.css y autocompletado del DSL de vibeCAD.
 *
 * Importar este módulo una vez antes de montar cualquier <Editor>.
 */
import * as monaco from 'monaco-editor'
import { loader } from '@monaco-editor/react'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import TsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

self.MonacoEnvironment = {
  getWorker(_workerId: string, label: string): Worker {
    if (label === 'typescript' || label === 'javascript') return new TsWorker()
    return new EditorWorker()
  }
}

loader.config({ monaco })

/* ---- Temas (colores de styles/theme.css) ---- */

monaco.editor.defineTheme('vibecad-light', {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#ffffff',
    'editor.lineHighlightBackground': '#f2f0ea',
    'editorLineNumber.foreground': '#b5b2aa',
    'editorLineNumber.activeForeground': '#6e6c66'
  }
})

monaco.editor.defineTheme('vibecad-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#30302e',
    'editor.lineHighlightBackground': '#3a3a37',
    'editorLineNumber.foreground': '#6e6c66',
    'editorLineNumber.activeForeground': '#a3a19a'
  }
})

export const MONACO_THEMES = { light: 'vibecad-light', dark: 'vibecad-dark' } as const

/* ---- Autocompletado del DSL ----
 * Declaraciones para el ámbito del código del modelo. Deben mantenerse
 * sincronizadas con engine/dsl.ts (DSL_NAMES / DSL_REFERENCE). */

const DSL_EXTRA_LIB = `
/** Sólido 3D encadenable (resultado de box, cylinder, union…). */
declare interface Solid {
  /** Desplaza el sólido (mm). */
  translate(x: number, y?: number, z?: number): Solid
  translate(v: [number, number, number]): Solid
  /** Rota el sólido en grados alrededor de X, Y, Z. */
  rotate(rx: number, ry?: number, rz?: number): Solid
  rotate(v: [number, number, number]): Solid
  /** Escala uniforme o por eje. */
  scale(s: number): Solid
  scale(sx: number, sy: number, sz?: number): Solid
  /** Espejo respecto al plano de normal dada. */
  mirror(normal: [number, number, number]): Solid
  union(...otros: Solid[]): Solid
  subtract(...otros: Solid[]): Solid
  intersect(...otros: Solid[]): Solid
}

/** Perfil 2D encadenable (resultado de circle, square, polygon…). */
declare interface Shape {
  translate(x: number, y?: number): Shape
  rotate(degrees: number): Shape
  scale(sx: number, sy?: number): Shape
  /** Expande (+) o contrae (−) el perfil. */
  offset(delta: number, opts?: { joinType?: 'round' | 'square' | 'miter'; segments?: number }): Shape
  /** Extruye el perfil en Z desde z=0. */
  extrude(height: number, opts?: { twist?: number; scaleTop?: number; divisions?: number; center?: boolean }): Solid
  /** Revoluciona el perfil alrededor del eje Z (el perfil debe estar en x ≥ 0). */
  revolve(opts?: { angle?: number; segments?: number }): Solid
}

/** Caja w×d×h centrada en el origen (si se omiten, d=h=w). */
declare function box(w: number, d?: number, h?: number, opts?: { center?: boolean }): Solid
/** Cilindro de radio r y altura h; r2 distinto crea un cono/tronco. */
declare function cylinder(r: number, h: number, opts?: { r2?: number; segments?: number; center?: boolean }): Solid
/** Esfera de radio r. */
declare function sphere(r: number, opts?: { segments?: number }): Solid

/** Círculo 2D de radio r. */
declare function circle(r: number, opts?: { segments?: number }): Shape
/** Rectángulo 2D w×d centrado (si se omite, d=w). */
declare function square(w: number, d?: number, opts?: { center?: boolean }): Shape
/** Polígono 2D a partir de puntos [[x,y], ...] en sentido antihorario. */
declare function polygon(points: [number, number][]): Shape
/** Expande (+) o contrae (−) un perfil 2D. */
declare function offset(shape: Shape, delta: number, opts?: { joinType?: 'round' | 'square' | 'miter'; segments?: number }): Shape

/** Extruye un perfil 2D en Z; twist en grados, scaleTop escala la cara superior. */
declare function extrude(shape: Shape, height: number, opts?: { twist?: number; scaleTop?: number; divisions?: number; center?: boolean }): Solid
/** Revoluciona un perfil 2D alrededor del eje Z. */
declare function revolve(shape: Shape, opts?: { angle?: number; segments?: number }): Solid

/** Unión booleana de sólidos. */
declare function union(...solidos: Solid[]): Solid
/** Resta de sólidos: base menos cortes. */
declare function difference(base: Solid, ...cortes: Solid[]): Solid
/** Intersección booleana de sólidos. */
declare function intersection(...solidos: Solid[]): Solid
/** Envolvente convexa de los sólidos dados. */
declare function hull(...solidos: Solid[]): Solid

declare function translate(v: [number, number, number], solido: Solid): Solid
declare function rotate(v: [number, number, number], solido: Solid): Solid
declare function scale(s: number | [number, number, number], solido: Solid): Solid
declare function mirror(normal: [number, number, number], solido: Solid): Solid

/** Resolución de las curvas (como $fn de OpenSCAD; por defecto 48). */
declare function setSegments(n: number): void
/** Marca el sólido final del modelo. Obligatorio, una sola vez, al final. */
declare function render(solido: Solid): void
`

monaco.typescript.javascriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ES2020,
  allowNonTsExtensions: true,
  checkJs: false
})
monaco.typescript.javascriptDefaults.addExtraLib(DSL_EXTRA_LIB, 'ts:vibecad-dsl.d.ts')

export { monaco }
