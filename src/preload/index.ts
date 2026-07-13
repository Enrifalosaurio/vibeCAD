import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type VibecadApi } from '@shared/types'

// Única superficie de contacto entre renderer y main.
// El renderer no tiene acceso a Node ni a Electron más allá de esto.
const api: VibecadApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.APP_GET_INFO)
}

contextBridge.exposeInMainWorld('vibecad', api)
