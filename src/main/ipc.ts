import { app, ipcMain, BrowserWindow } from 'electron'
import {
  IPC,
  type AppInfo,
  type ApplyCodeResult,
  type ChatProviderType,
  type ChatSendPayload,
  type ClaudeModelId,
  type SaveProjectPayload
} from '@shared/types'
import * as apiProvider from './claude'
import * as claudeCodeProvider from './claudeCodeProvider'
import { resolveApplyResult } from './applyBridge'
import { getModel, getProvider, hasApiKey, setApiKey, setModel, setProvider } from './settings'
import { exportStl, openProject, saveProject } from './files'

/** Registra todos los handlers IPC del main process. Llamar una sola vez. */
export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.APP_GET_INFO, (): AppInfo => {
    return { version: app.getVersion(), platform: process.platform }
  })

  /* ---- Chat con Claude (despachado según el proveedor configurado) ---- */

  ipcMain.handle(IPC.CHAT_SEND, async (event, payload: ChatSendPayload) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return
    if (getProvider() === 'claude-code') {
      await claudeCodeProvider.handleChatSend(win, payload)
    } else {
      await apiProvider.handleChatSend(win, payload)
    }
  })

  ipcMain.on(IPC.CHAT_CANCEL, () => {
    // Solo uno tiene un turno en vuelo; cancelar en ambos es inocuo
    apiProvider.cancelChat()
    claudeCodeProvider.cancelChat()
  })

  ipcMain.handle(IPC.CHAT_APPLY_RESULT, (_event, result: ApplyCodeResult) => {
    const { requestId, ...applied } = result
    resolveApplyResult(requestId, applied)
  })

  /* ---- API key y proveedor ---- */

  ipcMain.handle(IPC.APIKEY_SET, (_event, key: string) => setApiKey(key))
  ipcMain.handle(IPC.APIKEY_TEST, (_event, key?: string) => apiProvider.testApiKey(key))
  ipcMain.handle(IPC.APIKEY_HAS, () => hasApiKey())
  ipcMain.handle(IPC.PROVIDER_GET, () => getProvider())
  ipcMain.handle(IPC.PROVIDER_SET, (_event, provider: ChatProviderType) => setProvider(provider))
  ipcMain.handle(IPC.MODEL_GET, () => getModel())
  ipcMain.handle(IPC.MODEL_SET, (_event, model: ClaudeModelId) => setModel(model))

  /* ---- Archivos ---- */

  ipcMain.handle(IPC.FILE_OPEN_PROJECT, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    return win ? openProject(win) : null
  })

  ipcMain.handle(IPC.FILE_SAVE_PROJECT, (event, payload: SaveProjectPayload) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    return win ? saveProject(win, payload) : null
  })

  ipcMain.handle(IPC.FILE_EXPORT_STL, (event, stl: ArrayBuffer) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    return win ? exportStl(win, stl) : false
  })

  ipcMain.handle(IPC.CHAT_RESET, () => {
    apiProvider.resetConversation()
    claudeCodeProvider.resetConversation()
  })
}
