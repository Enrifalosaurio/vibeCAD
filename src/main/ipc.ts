import { app, ipcMain } from 'electron'
import { IPC, type AppInfo } from '@shared/types'

/** Registra todos los handlers IPC del main process. Llamar una sola vez. */
export function registerIpcHandlers(): void {
  ipcMain.handle(IPC.APP_GET_INFO, (): AppInfo => {
    return { version: app.getVersion(), platform: process.platform }
  })
}
