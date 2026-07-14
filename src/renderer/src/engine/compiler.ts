/**
 * Gestor del worker de compilación (lado renderer).
 * - Una petición en vuelo por id; las respuestas se casan por id.
 * - Watchdog: si una compilación excede el timeout (bucle infinito en el
 *   código del usuario), se mata el worker, se respawnea y se resuelve
 *   con error. El WASM tarda ~100-300 ms en arrancar de nuevo.
 */
import type { CompileResult } from '@shared/types'
import type { CompileResponse } from './modelWorker'

const COMPILE_TIMEOUT_MS = 5000

interface Pending {
  resolve: (result: CompileResult) => void
  timer: ReturnType<typeof setTimeout>
}

class ModelCompiler {
  private worker: Worker | null = null
  private nextId = 1
  private pending = new Map<number, Pending>()

  private spawnWorker(): Worker {
    const worker = new Worker(new URL('./modelWorker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<CompileResponse>) => {
      const data = event.data
      const entry = this.pending.get(data.id)
      if (!entry) return // respuesta obsoleta o ping de arranque
      this.pending.delete(data.id)
      clearTimeout(entry.timer)
      entry.resolve(data.ok ? { ok: true, mesh: data.mesh, stats: data.stats } : { ok: false, error: data.error })
    }
    worker.onerror = (event) => {
      this.failAllPending(`Fallo interno del worker: ${event.message ?? 'desconocido'}`)
    }
    return worker
  }

  private ensureWorker(): Worker {
    if (!this.worker) this.worker = this.spawnWorker()
    return this.worker
  }

  private failAllPending(message: string): void {
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timer)
      entry.resolve({ ok: false, error: { message } })
    }
    this.pending.clear()
  }

  private onTimeout(id: number): void {
    const entry = this.pending.get(id)
    if (!entry) return
    this.pending.delete(id)
    // El worker está colgado (p. ej. while(true)): matar y respawnear
    this.worker?.terminate()
    this.worker = null
    this.failAllPending('Compilación cancelada: el worker se reinició')
    this.ensureWorker()
    entry.resolve({
      ok: false,
      error: { message: `Tiempo de compilación excedido (${COMPILE_TIMEOUT_MS / 1000} s): ¿bucle infinito?` }
    })
  }

  /** Precalienta el worker (carga del WASM) sin compilar nada. */
  warmUp(): void {
    this.ensureWorker()
  }

  compile(code: string): Promise<CompileResult> {
    const worker = this.ensureWorker()
    const id = this.nextId++
    return new Promise<CompileResult>((resolve) => {
      const timer = setTimeout(() => this.onTimeout(id), COMPILE_TIMEOUT_MS)
      this.pending.set(id, { resolve, timer })
      worker.postMessage({ id, code })
    })
  }
}

/** Instancia única compartida por toda la app. */
export const compiler = new ModelCompiler()
