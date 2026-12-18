import { clamp } from '../core/geometry'
import { randomSeed } from '../core/clock'
import type { Cue } from '../game/loom'

export const BPM = 112
export const BEAT = 60 / BPM
export const RATE = 48000
export const SCALE = [293.665, 329.628, 369.994, 440, 493.883, 587.33, 659.255, 739.989, 880]
export const STEMS = ['loom', 'guzheng', 'tension'] as const
export type Voice = Cue | 'glide' | typeof STEMS[number]
const tau = Math.PI * 2
const seconds: Record<Voice, number> = {
  pin: .35, snap: .54, latch: .39, pluck: 1.4, glide: 1.5, dash: .3, cinch: 1.48, grand: 2,
  hit: .22, defeat: .45, convert: .68, hurt: .47, loom: 1.08,
  lock: .55, snip: .64, clink: .29, shatter: 1.35, slam: .72, volley: .43,
  phase: 1.74, scissors: .96, draft: 1.2, pick: .84, clear: 1.58, victory: 3.7,
  guzheng: 1.55, tension: 2.15 * BEAT,
}

const bass = [73.416, 110, 123.471, 98]
// A four-bar call and response. The second pluck of each pair is an offbeat.
const harpPattern = [
  0, 2, 3, 5, 6, 5, 3, 2,
  1, 3, 4, 6, 8, 6, 5, 3,
  4, 2, 0, 2, 4, 5, 7, 6,
  5, 3, 1, 0, 3, 4, 2, 1,
]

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
  function air(f0: number, f1: number, level: number, duration: number, sustain = false, q = .955) {
    let a = 0, b = 0
    layer(0, duration, t => {
      const u = t / duration
      const w = tau * (f0 + (f1 - f0) * u) / RATE
      const next = (random() - .5) * Math.sin(w) + 2 * q * Math.cos(w) * a - q * q * b
      b = a
      a = next
      return next * level * (sustain ? 1 : Math.sin(Math.PI * u) * (1 - u))
    })
  }
  function sweep(f0: number, f1: number, level: number, duration: number, delay = 0) {
    layer(delay, duration, t => {
      const u = t / duration
      return level * Math.sin(Math.PI * u) * Math.sin(tau * t * (f0 + .5 * (f1 - f0) * u))
    })
  }
  function bronze(f: number, level: number, decay: number, at = 0) {
    tone(f, level, decay, at)
    tone(f * 1.485, level * .59, decay * 1.4, at)
    tone(f * 2.709, level * .42, decay * 1.9, at)
    tone(f * 4.37, level * .21, decay * 2.3, at)
  }
  // Contact noise, followed by the closely spaced ringing modes of two blades.
  function steel(f: number, level: number, at: number) {
    layer(at, .062, t => level * (random() - .5) * Math.exp(-83*t))
    for (const ratio of [1, 1.013, 1.737, 2.173, 2.198, 2.985]) {
      tone(f * ratio, level * .36 / ratio, 5 + 7 * ratio, at + .002 * ratio)
    }
  }
  function harp(notes: number[], spacing: number, level: number, at = 0) {
    notes.forEach((note, i) => {
      const start = at + spacing * i
      pluck(SCALE[note], level, start)
      tone(SCALE[note] * 2.006, .18 * level, 6.8, start + .009)
    })
  }
  // Bow pressure rises through the note, opening up the upper partials. The
  // delayed vibrato modulates instantaneous frequency, not the attack.
  function bow(f: number, level: number, duration: number, at: number) {
    let phase = 0
    layer(at, duration, t => {
      const pressure = Math.sin(Math.PI * t / duration)
      phase += tau * f / RATE * (1 + .005 * Math.min(1, t * 3) * Math.sin(tau * 5.5 * t))
      const body = Math.sin(phase) + .41 * Math.sin(2 * phase) + .22 * Math.sin(3 * phase)
      const edge = .25 * Math.sin(4 * phase) + .16 * Math.sin(7 * phase) + .047 * (random() - .5)
      return pressure * level * (body + pressure * edge)
    })
  }
  function brass(f: number, level: number, at: number) {
    layer(at, 1.85, t => {
      const swell = (1 - Math.exp(-19 * t)) * Math.exp(-1.88 * t)
      const phase = tau * (f * t - .06 * (1 - Math.exp(-29 * t)))
      const bite = Math.sin(3 * phase) + .45 * Math.sin(4 * phase) + .27 * Math.sin(5 * phase)
      return level * swell * (Math.sin(phase) + .59 * Math.sin(2 * phase) + .51 * swell * bite)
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
    case 'lock':
      air(3200, 5400, .032, .55, false, .991)
      sweep(3200, 5400, .024, .55)
      sweep(3230, 5355, .019, .55)
      tone(1760, .088, 12); tone(2217, .075, 24, .405)
      steel(1526, .119, .005)
      break
    case 'snip':
      air(5300, 2050, .2, .122)
      steel(1654, .29, 0)
      steel(2214, .23, .053)
      bronze(384, .23, 50, .052)
      sweep(497, 207, .105, .175, .051)
      sweep(489, 142, .086, .19, .051)
      break
    case 'clink':
      bronze(461, .184, 23)
      air(2150, 850, .081, .054)
      steel(1344, .11, .002)
      break
    case 'shatter':
      air(2400, 980, .146, .108)
      steel(1321, .247, 0)
      steel(1778, .19, .049)
      steel(2680, .141, .15)
      bronze(173, .31, 5.1)
      bronze(467, .16, 7.1, .057)
      for (let i = 0; i < 7; i++) {
        tone(SCALE[8 - i] * 2.007, .079, 9 + i, .08 + i * .036)
      }
      break
    case 'slam':
      sweep(168, 54, .32, .19)
      air(800, 180, .17, .31)
      bronze(146.832, .27, 8)
      steel(975, .166, .008)
      break
    case 'volley':
      air(1220, 3120, .078, .204)
      for (let i = 0; i < 4; i++) {
        pluck(SCALE[i + 2], .102, i * .034)
        sweep(890 + 83 * i, 1670 + i * 100, .033, .085, i * .034)
      }
      break
    case 'phase':
      sweep(147, 587, .147, .42)
      sweep(147, 73, .207, .42)
      air(460, 3920, .163, .525)
      bronze(110, .32, 3.5, .295)
      bronze(545, .097, 4.9, .317)
      harp([8, 6, 5, 3, 2, 0], .063, .217, .32)
      break
    case 'scissors':
      air(4010, 970, .208, .145)
      bronze(735, .236, 11)
      bronze(362, .279, 8, .027)
      tone(109, .31, 8, .04)
      steel(1984, .285, .009)
      steel(1319, .249, .063)
      sweep(2450, 1760, .041, .075)
      break
    case 'draft':
      harp([3, 5, 6], .11, .24)
      tone(1760, .072, 6, .224)
      break
    case 'pick':
      harp([5, 8], .059, .246)
      bronze(1108, .103, 8, .043)
      break
    case 'clear':
      harp([0, 2, 3, 4, 5], .077, .227)
      tone(146.832, .141, 3.4)
      tone(880, .084, 4.3, .31)
      break
    case 'victory':
      bronze(146.832, .245, 2.82)
      harp([0, 2, 3, 5, 6, 8], BEAT / 6, .225)
      brass(146.832, .236, .015)
      brass(220, .189, BEAT)
      harp([8, 6, 5, 3], BEAT / 4, .184, BEAT)
      brass(293.665, .181, BEAT * 2)
      brass(369.994, .145, BEAT * 2.5)
      brass(146.832, .21, BEAT * 3)
      brass(220, .158, BEAT * 3)
      bronze(293.665, .15, 2.87, BEAT * 3)
      harp([0, 2, 3, 5, 8, 5], .067, .21, BEAT * 3)
      break
    case 'loom': {
      const f = bass[Math.floor(value / 4) % 4]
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
    case 'guzheng': {
      const i = (value % 16) * 2
      const note = harpPattern[i]
      const echo = harpPattern[i + 1]
      const strong = value % 4 === 0
      pluck(SCALE[note], strong ? .255 : .191)
      tone(SCALE[note] * 2.004, .034, 8.6, .005)
      if (strong) pluck(SCALE[note] / 2, .096, .013)
      if (value % 4 === 3) pluck(SCALE[echo + 1], .084, BEAT * .39)
      pluck(SCALE[echo], .138, BEAT * .515)
      break
    }
    case 'tension': {
      const f = bass[Math.floor(value / 4) % 4]
      const beat = value % 4
      if (beat % 2 === 0) {
        bow(f * 2, .192, BEAT * 2.13, 0)
        bow(f * (beat === 0 ? 3 : 4), .126, BEAT * 1.72, BEAT * .23)
      }
      bronze(beat % 2 ? 724 : 362, beat % 2 ? .091 : .124, 28)
      if (beat % 2) steel(1702, .09, .007)
      if (beat === 3) {
        bronze(966, .064, 38, BEAT / 2)
        bronze(1086, .058, 39, BEAT * .75)
      }
      break
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = .93 * Math.tanh(data[i])
  return data
}
