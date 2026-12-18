import type { Levels } from '../audio/engine'
import type { Loom } from '../game/loom'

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

export type Records = { campaign:number, act:number, time:number, endless:number, wave:number }
const recordKey = 'gilded-loom:records'

export function loadRecords(): Records {
  const best: Records = {campaign:0,act:0,time:0,endless:0,wave:0}
  try {
    const saved = JSON.parse(localStorage.getItem(recordKey) || '{}')
    for (const k of Object.keys(best) as (keyof Records)[]) {
      if (Number.isFinite(saved[k]) && saved[k]>0) best[k] = saved[k]
    }
    best.act = Math.min(5,Math.floor(best.act))
  } catch { /* Fresh records in private or storage-restricted frames. */ }
  return best
}

export function remember(g: Loom,best: Records) {
  let changed = false
  function improve(k: keyof Records,value:number) {
    if (value>best[k]) { best[k]=value; changed=true }
  }
  improve(g.mode,g.score)
  if (g.mode==='endless') improve('wave',g.wave)
  else {
    improve('act',g.act)
    if (g.result==='victory' && g.time>0 && (!best.time || g.time<best.time)) {
      best.time = g.time
      changed = true
    }
  }
  if (changed) {
    try { localStorage.setItem(recordKey,JSON.stringify(best)) } catch { /* Session-only records. */ }
  }
}
