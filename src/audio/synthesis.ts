import { clamp } from '../core/geometry'
import { randomSeed } from '../core/clock'
import type { Cue } from '../game/loom'

export const BPM = 112
export const RATE = 48000
export const SCALE = [293.665, 329.628, 369.994, 440, 493.883, 587.33, 659.255, 739.989, 880]
export type Voice = Cue | 'glide' | 'loom'
const tau = Math.PI * 2
const seconds: Record<Voice, number> = {
  pin: .35, snap: .54, latch: .39, pluck: 1.4, glide: 1.5, dash: .3, cinch: 1.48, grand: 2,
  hit: .22, defeat: .45, convert: .68, hurt: .47, loom: 1.08,
}

export function pitch(span: number) {
  return SCALE[Math.round(clamp((720 - span) / 630, 0, 1) * 8)]
}

// Pure mono PCM is shared by the live Web Audio sources and offline diagnostics.
export function synth(voice: Voice, value = 0) {
  const data = new Float32Array(Math.ceil(RATE * seconds[voice]))
  const random = randomSeed(763)
  function layer(delay: number, duration: number, fn: (t: number) => number) {
    const first = Math.round(delay * RATE)
    const n = Math.min(Math.round(duration * RATE), data.length - first)
    for (let i = 0; i < n; i++) {
      const fade = Math.min(1, i / 56, (n - 1 - i) / 600)
      data[first + i] += fn(i / RATE) * fade
    }
  }
  function tone(f: number, level: number, decay: number, delay = 0) {
    layer(delay, 8 / decay, t => level * Math.exp(-t * decay) * Math.sin(tau * f * t))
  }
  // Karplus-Strong. The two-tap bridge filter shortens the delay by half a sample.
  function pluck(f: number, level: number, delay = 0) {
    const n = Math.round(RATE / f + .5)
    const string = Float32Array.from({ length: n }, (_, i) =>
      .54 * Math.sin(tau * i / n) + .23 * Math.sin(2 * tau * i / n) + (random() - .5) * .9)
    const mean = string.reduce((sum, x) => sum + x, 0) / n
    for (let k = 0; k < n; k++) string[k] -= mean
    const loss = Math.exp(-2.4 / f)
    let i = 0
    layer(delay, 1.6, t => {
      const j = (i + 1) % n
      const sample = string[i]
      string[i] = loss * .5 * (sample + string[j])
      i = j
      return sample * level * Math.exp(-.55 * t)
    })
  }
  // Swept resonator excited with seeded white noise.
  function air(f0: number, f1: number, level: number, duration: number, sustain = false) {
    let a = 0, b = 0
    const q = .955
    layer(0, duration, t => {
      const u = t / duration
      const w = tau * (f0 + (f1 - f0) * u) / RATE
      const next = (random() - .5) * Math.sin(w) + 2 * q * Math.cos(w) * a - q * q * b
      b = a
      a = next
      return next * level * (sustain ? 1 : Math.sin(Math.PI * u) * (1 - u))
    })
  }
  switch (voice) {
    case 'pin':
      tone(1480, .26, 24); tone(2960, .1, 48); tone(159, .32, 56)
      break
    case 'glide':
      air(2450, 2450, .065, 1.5, true)
      break
    case 'snap':
      tone(880, .2, 9); tone(1761, .09, 14, .043); tone(2636, .055, 11, .085)
      break
    case 'cinch':
    case 'grand': {
      const grand = voice === 'grand'
      const voices = grand ? [0, 2, 3, 5, 6, 8] : [0, 2, 3, 5, 6]
      const weight = Math.min(8, value)
      voices.forEach((index, i) => {
        const start = i * (.046 - weight * .0018)
        pluck(SCALE[index], .24 + weight * .012, start)
        tone(SCALE[index] * 2.003, .041, 8, start + .004)
      })
      air(730, 5230, .118, .22)
      if (grand) {
        tone(220, .16, 2.7); tone(553, .076, 3.7, .1); tone(1759, .058, 3.8, .23)
        pluck(146.83, .3, .064)
      }
      break
    }
    case 'latch':
      tone(220, .4, 54); tone(522, .17, 38, .022); pluck(440, .2, .026)
      break
    case 'pluck':
      pluck(pitch(value), .66); air(5800, 1900, .062, .09)
      break
    case 'dash':
      air(380, 3420, .18, .25); tone(1318.51, .071, 15, .052)
      break
    case 'hit':
      tone(242, .26, 46); tone(938, .13, 40); air(1200, 580, .08, .086)
      break
    case 'defeat':
      tone(SCALE[value % 5] * 2, .16, 14); tone(SCALE[value % 5 + 2] * 2, .09, 12, .046)
      break
    case 'convert':
      for (let i = 0; i < Math.min(5, value || 1); i++) tone(SCALE[i + 3] * 2, .105, 10, i * .044)
      break
    case 'hurt':
      tone(98, .38, 11); tone(196, .14, 19); air(1720, 320, .17, .19)
      break
    case 'loom': {
      const f = [73.416, 110, 123.471, 98][Math.floor(value / 4) % 4]
      const beat = value % 4
      const strong = beat === 0 || beat === 2
      tone(strong ? 156 : 283, strong ? .185 : .095, 43)
      tone(strong ? 471 : 793, .066, 60)
      if (strong) {
        const root = f * (beat === 0 ? 1 : 1.5)
        tone(root, .255, 4.3); tone(root * 2.002, .106, 6.6)
        pluck(root, .12, .014)
      } else {
        tone(f * 4, .072, 7, 30 / BPM)
        air(1450, 640, .035, .14)
      }
      break
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = .93 * Math.tanh(data[i])
  return data
}
