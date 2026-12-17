import type { Levels } from '../audio/engine'

export type Settings = Levels & { zh: boolean, reduce: boolean }
const key = 'gilded-loom:settings'
const defaults: Settings = { master:.72, music:.55, sfx:.78, mute:false, zh:true, reduce:false }

export function loadSettings(): Settings {
  const prefs = { ...defaults }
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '{}')
    for (const id of ['master','music','sfx'] as const)
      if (Number.isFinite(stored[id]) && stored[id]>=0 && stored[id]<=1) prefs[id] = stored[id]
    for (const id of ['mute','zh','reduce'] as const)
      if (typeof stored[id] === 'boolean') prefs[id] = stored[id]
  } catch { /* Sandboxed frames can deny storage. Use session defaults. */ }
  return prefs
}

export function saveSettings(prefs: Settings) {
  try { localStorage.setItem(key, JSON.stringify(prefs)) } catch { /* Play remains available. */ }
}
