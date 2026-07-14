/**
 * Diálogos y E/S de archivos: proyectos .vibecad (JSON) y exportación STL.
 * Todo pasa por el main process — el renderer no toca el sistema de archivos.
 */
import { dialog, type BrowserWindow } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import {
  PROJECT_FILE_VERSION,
  type ProjectFile,
  type SaveProjectPayload
} from '@shared/types'

/** Abre un proyecto .vibecad. Devuelve null si el usuario cancela. */
export async function openProject(win: BrowserWindow): Promise<ProjectFile | null> {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Abrir proyecto vibeCAD',
    filters: [{ name: 'Proyecto vibeCAD', extensions: ['vibecad'] }],
    properties: ['openFile']
  })
  if (canceled || filePaths.length === 0) return null

  const path = filePaths[0]
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8')) as Partial<ProjectFile>
    if (parsed.version !== PROJECT_FILE_VERSION || typeof parsed.code !== 'string') {
      throw new Error('estructura no reconocida')
    }
    return {
      version: PROJECT_FILE_VERSION,
      name: parsed.name || basename(path, '.vibecad'),
      code: parsed.code,
      chat: Array.isArray(parsed.chat) ? parsed.chat : [],
      savedAt: parsed.savedAt ?? ''
    }
  } catch (err) {
    dialog.showErrorBox(
      'No se pudo abrir el proyecto',
      `${basename(path)} no es un proyecto vibeCAD válido (${err instanceof Error ? err.message : String(err)})`
    )
    return null
  }
}

/** Guarda el proyecto. Devuelve el nombre elegido o null si se cancela. */
export async function saveProject(win: BrowserWindow, payload: SaveProjectPayload): Promise<{ name: string } | null> {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Guardar proyecto vibeCAD',
    defaultPath: 'modelo.vibecad',
    filters: [{ name: 'Proyecto vibeCAD', extensions: ['vibecad'] }]
  })
  if (canceled || !filePath) return null

  const path = filePath.endsWith('.vibecad') ? filePath : `${filePath}.vibecad`
  const name = basename(path, '.vibecad')
  const project: ProjectFile = {
    version: PROJECT_FILE_VERSION,
    name,
    code: payload.code,
    chat: payload.chat,
    savedAt: new Date().toISOString()
  }
  await writeFile(path, JSON.stringify(project, null, 2), 'utf8')
  return { name }
}

/** Exporta el STL binario. Devuelve false si el usuario cancela. */
export async function exportStl(win: BrowserWindow, stl: ArrayBuffer): Promise<boolean> {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Exportar STL',
    defaultPath: 'modelo.stl',
    filters: [{ name: 'STL binario', extensions: ['stl'] }]
  })
  if (canceled || !filePath) return false
  const path = filePath.endsWith('.stl') ? filePath : `${filePath}.stl`
  await writeFile(path, Buffer.from(stl))
  return true
}
