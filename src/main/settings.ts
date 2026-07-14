/**
 * Ajustes persistidos del main process. La API key de Anthropic se guarda
 * cifrada con safeStorage (claves del SO) y solo se descifra aquí: el
 * renderer nunca la ve — únicamente puede establecerla o probarla vía IPC.
 */
import { app, safeStorage } from 'electron'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'

import { CLAUDE_MODEL_ID, CLAUDE_MODELS, type ChatProviderType, type ClaudeModelId } from '@shared/types'

interface SettingsFile {
  /** API key cifrada con safeStorage, en base64 */
  apiKeyEncrypted?: string
  /** Proveedor de chat: API de Anthropic o Claude Code local (suscripción) */
  provider?: ChatProviderType
  /** Modelo del proveedor API */
  model?: ClaudeModelId
}

function settingsPath(): string {
  return join(app.getPath('userData'), 'vibecad-settings.json')
}

function readSettings(): SettingsFile {
  try {
    return JSON.parse(readFileSync(settingsPath(), 'utf8')) as SettingsFile
  } catch {
    return {}
  }
}

function writeSettings(settings: SettingsFile): void {
  const path = settingsPath()
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(settings, null, 2), 'utf8')
}

export function setApiKey(key: string): void {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('El cifrado del sistema no está disponible (safeStorage)')
  }
  const trimmed = key.trim()
  if (!trimmed) throw new Error('La API key está vacía')
  writeSettings({ ...readSettings(), apiKeyEncrypted: safeStorage.encryptString(trimmed).toString('base64') })
}

/** Devuelve la API key en claro o null si no hay ninguna guardada. */
export function getApiKey(): string | null {
  const { apiKeyEncrypted } = readSettings()
  if (!apiKeyEncrypted) return null
  try {
    return safeStorage.decryptString(Buffer.from(apiKeyEncrypted, 'base64'))
  } catch {
    return null // clave del SO cambiada o archivo corrupto: tratar como ausente
  }
}

export function hasApiKey(): boolean {
  return getApiKey() !== null
}

export function getProvider(): ChatProviderType {
  return readSettings().provider === 'claude-code' ? 'claude-code' : 'api'
}

export function setProvider(provider: ChatProviderType): void {
  writeSettings({ ...readSettings(), provider })
}

export function getModel(): ClaudeModelId {
  const saved = readSettings().model
  return CLAUDE_MODELS.some((m) => m.id === saved) ? (saved as ClaudeModelId) : CLAUDE_MODEL_ID
}

export function setModel(model: ClaudeModelId): void {
  if (!CLAUDE_MODELS.some((m) => m.id === model)) return
  writeSettings({ ...readSettings(), model })
}
