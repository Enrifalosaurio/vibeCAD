/**
 * Worker de compilación: evalúa el código del modelo con el DSL inyectado
 * y devuelve la malla resultante. Corre aislado del DOM y de Electron;
 * lo peor que puede hacer código malicioso aquí es quemar CPU (y el
 * watchdog de compiler.ts lo mata a los 5 s).
 */
import Module from 'manifold-3d'
import wasmUrl from 'manifold-3d/manifold.wasm?url'
import type { ManifoldToplevel } from 'manifold-3d'
import type { CompileError, CompileResult } from '@shared/types'
import { createDslSession, DSL_NAMES } from './dsl'

export interface CompileRequest {
  id: number
  code: string
}

export type CompileResponse = { id: number } & CompileResult

// El código del usuario se evalúa como cuerpo de una función que recibe el
// DSL y lo destructura en su ámbito. Prefijo idéntico para sonda y ejecución.
const PREFIX = `"use strict";\nconst { ${DSL_NAMES.join(', ')} } = __dsl;\n`

const manifoldReady: Promise<ManifoldToplevel> = Module({ locateFile: () => wasmUrl }).then((M) => {
  M.setup()
  return M
})

/**
 * new Function() envuelve el cuerpo en líneas extra que varían según el motor
 * JS. Se calcula el desfase lanzando un error controlado en la línea 1 del
 * "código de usuario" y viendo en qué línea real aparece.
 */
const lineOffset: number = (() => {
  try {
    new Function('__dsl', `${PREFIX}throw new Error('__probe__')`)({})
  } catch (err) {
    const line = extractAnonymousLine(err)
    if (line !== undefined) return line - 1
  }
  return 0
})()

function extractAnonymousLine(err: unknown): number | undefined {
  const stack = err instanceof Error ? (err.stack ?? '') : ''
  const match = stack.match(/<anonymous>:(\d+)(?::(\d+))?/)
  return match ? Number(match[1]) : undefined
}

function toCompileError(err: unknown): CompileError {
  const message = err instanceof Error ? err.message : String(err)
  const rawLine = extractAnonymousLine(err)
  if (rawLine === undefined || lineOffset === 0) return { message }
  const line = rawLine - lineOffset
  return line >= 1 ? { message, line } : { message }
}

async function compile(code: string): Promise<CompileResult> {
  const M = await manifoldReady
  const session = createDslSession(M)
  const t0 = performance.now()
  try {
    const fn = new Function('__dsl', PREFIX + code)
    fn(session.api)

    const result = session.getResult()
    const mesh = result.getMesh()
    const bbox = result.boundingBox()
    const ms = Math.round(performance.now() - t0)

    // vertProperties intercala numProp floats por vértice; los 3 primeros son xyz
    const np = mesh.numProp
    let positions: Float32Array
    if (np === 3) {
      positions = mesh.vertProperties.slice()
    } else {
      const numVerts = mesh.vertProperties.length / np
      positions = new Float32Array(numVerts * 3)
      for (let v = 0; v < numVerts; v++) {
        positions[v * 3] = mesh.vertProperties[v * np]
        positions[v * 3 + 1] = mesh.vertProperties[v * np + 1]
        positions[v * 3 + 2] = mesh.vertProperties[v * np + 2]
      }
    }
    const indices = mesh.triVerts.slice()

    return {
      ok: true,
      mesh: { positions, indices },
      stats: {
        triangles: indices.length / 3,
        vertices: positions.length / 3,
        ms,
        bbox: {
          min: [bbox.min[0], bbox.min[1], bbox.min[2]],
          max: [bbox.max[0], bbox.max[1], bbox.max[2]]
        }
      }
    }
  } catch (err) {
    return { ok: false, error: toCompileError(err) }
  } finally {
    session.cleanup()
  }
}

self.onmessage = async (event: MessageEvent<CompileRequest>) => {
  const { id, code } = event.data
  const result = await compile(code)
  const response: CompileResponse = { id, ...result }
  if (result.ok) {
    self.postMessage(response, {
      transfer: [result.mesh.positions.buffer, result.mesh.indices.buffer]
    })
  } else {
    self.postMessage(response)
  }
}

// Aviso de "listo" para que el compilador pueda medir el arranque del WASM
manifoldReady.then(() => self.postMessage({ id: -1, ok: true, ready: true }))
