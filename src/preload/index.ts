import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  IPC,
  type ApplyCodeRequest,
  type ApplyCodeResult,
  type ChatErrorEvent,
  type ChatSendPayload,
  type ChatToolCallEvent,
  type VibecadApi
} from '@shared/types'

/** Suscripción a un evento main→renderer; devuelve la función de baja. */
function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T): void => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

// Única superficie de contacto entre renderer y main.
// El renderer no tiene acceso a Node ni a Electron más allá de esto.
const api: VibecadApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.APP_GET_INFO),

  // Chat
  sendChat: (payload: ChatSendPayload) => ipcRenderer.invoke(IPC.CHAT_SEND, payload),
  cancelChat: () => ipcRenderer.send(IPC.CHAT_CANCEL),
  onChatDelta: (cb) => subscribe<string>(IPC.CHAT_DELTA, cb),
  onChatToolCall: (cb) => subscribe<ChatToolCallEvent>(IPC.CHAT_TOOL_CALL, cb),
  onChatDone: (cb) => subscribe<void>(IPC.CHAT_DONE, () => cb()),
  onChatError: (cb) => subscribe<ChatErrorEvent>(IPC.CHAT_ERROR, cb),

  // Round-trip de compilación main→renderer→main
  onApplyCode: (cb) => subscribe<ApplyCodeRequest>(IPC.CHAT_APPLY_CODE, cb),
  sendApplyResult: (result: ApplyCodeResult) => void ipcRenderer.invoke(IPC.CHAT_APPLY_RESULT, result),

  // API key
  setApiKey: (key: string) => ipcRenderer.invoke(IPC.APIKEY_SET, key),
  testApiKey: (key?: string) => ipcRenderer.invoke(IPC.APIKEY_TEST, key),
  hasApiKey: () => ipcRenderer.invoke(IPC.APIKEY_HAS),

  // Proveedor de chat
  getProvider: () => ipcRenderer.invoke(IPC.PROVIDER_GET),
  setProvider: (provider) => ipcRenderer.invoke(IPC.PROVIDER_SET, provider),

  // Modelo (proveedor API)
  getModel: () => ipcRenderer.invoke(IPC.MODEL_GET),
  setModel: (model) => ipcRenderer.invoke(IPC.MODEL_SET, model),

  // Archivos
  openProject: () => ipcRenderer.invoke(IPC.FILE_OPEN_PROJECT),
  saveProject: (payload) => ipcRenderer.invoke(IPC.FILE_SAVE_PROJECT, payload),
  exportStl: (stl) => ipcRenderer.invoke(IPC.FILE_EXPORT_STL, stl),
  resetChat: () => ipcRenderer.invoke(IPC.CHAT_RESET)
}

contextBridge.exposeInMainWorld('vibecad', api)
