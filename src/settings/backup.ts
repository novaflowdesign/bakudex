import type { AppData } from '../data/types'

/** Backup file: all tables as loaded (photos stay in Storage, only their paths are included). */
export function backupJson(data: AppData, now = new Date()): { fileName: string; json: string } {
  const date = now.toISOString().slice(0, 10)
  const payload = { app: 'bakudex', version: 1, exported_at: now.toISOString(), ...data }
  return { fileName: `bakudex-backup-${date}.json`, json: JSON.stringify(payload, null, 2) }
}

export function downloadBackup(data: AppData): void {
  const { fileName, json } = backupJson(data)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
