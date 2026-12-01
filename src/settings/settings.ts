import { useSyncExternalStore } from 'react'
import type { BakuganType } from '../progress/types'

/** Per-device view preferences (localStorage). Not data: nothing here affects counting. */
export interface Settings {
  showBattleGear: boolean
  showTraps: boolean
}

const KEY = 'bakudex:settings'
const DEFAULTS: Settings = { showBattleGear: false, showTraps: false }

function read(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

let current = read()
const listeners = new Set<() => void>()

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // ignore: the setting still applies until reload
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, () => current)
}

/** Extra types whose counters are shown next to the Bakugan ones. */
export function extraTypes(s: Settings): BakuganType[] {
  const types: BakuganType[] = []
  if (s.showBattleGear) types.push('battle_gear')
  if (s.showTraps) types.push('trap')
  return types
}
