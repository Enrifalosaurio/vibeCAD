/**
 * Puente main→renderer→main para aplicar código propuesto por Claude:
 * el main pide al renderer que compile (el worker CSG vive allí) y espera
 * el resumen. Compartido por ambos proveedores de chat.
 */
import type { BrowserWindow } from 'electron'
import { IPC, type ApplyCodeRequest, type AppliedResult } from '@shared/types'

const APPLY_TIMEOUT_MS = 15000

let applyRequestSeq = 0
const pendingApplies = new Map<number, (result: AppliedResult) => void>()

/** El renderer devuelve el resultado de compilar el código de una tool call. */
export function resolveApplyResult(requestId: number, result: AppliedResult): void {
  const resolve = pendingApplies.get(requestId)
  if (!resolve) return
  pendingApplies.delete(requestId)
  resolve(result)
}

/** Pide al renderer que aplique y compile el código; espera el resultado. */
export function applyCodeInRenderer(win: BrowserWindow, code: string, explanation: string): Promise<AppliedResult> {
  const requestId = ++applyRequestSeq
  return new Promise<AppliedResult>((resolve) => {
    const timer = setTimeout(() => {
      pendingApplies.delete(requestId)
      resolve({ ok: false, error: { message: 'La aplicación no respondió al aplicar el código (timeout)' } })
    }, APPLY_TIMEOUT_MS)
    pendingApplies.set(requestId, (result) => {
      clearTimeout(timer)
      resolve(result)
    })
    const request: ApplyCodeRequest = { requestId, code, explanation }
    win.webContents.send(IPC.CHAT_APPLY_CODE, request)
  })
}
