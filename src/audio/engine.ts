import { BEAT, RATE, STEMS, pitch, synth, type Voice } from './synthesis'
import type { Sound } from '../game/loom'

export type Levels = { master: number, music: number, sfx: number, mute: boolean }
const ceremony = new Set<Voice>(['draft','pick','clear','victory'])
export const FADE = { guzheng: .17, tension: .31 }

// Keep the three parts on the same absolute beat grid even after a throttled tab.
export function scheduleWindow(origin: number, next: number, now: number,
  emit: (voice: typeof STEMS[number], beat: number, at: number) => void) {
  let index = Math.max(next, Math.ceil((now - origin - .02) / BEAT))
  while (origin + index * BEAT < now + .18) {
    const at = origin + index * BEAT
    for (const stem of STEMS) emit(stem, index % 16, at)
    index++
  }
  return index
}

export function musicTargets(combat: boolean, resonance: number, tension: boolean) {
  const accent = Math.min(7, Math.max(0, Math.floor(resonance) - 1))
  return {
    guzheng: combat || accent ? .46 + .07 * accent : 0,
    tension: tension ? .87 : 0,
  }
}

export function buses(ctx: BaseAudioContext) {
  const master = ctx.createGain(), music = ctx.createGain(), sfx = ctx.createGain()
  const combat = ctx.createGain(), guzheng = ctx.createGain(), tension = ctx.createGain()
  guzheng.gain.value = tension.gain.value = 0
  guzheng.connect(music)
  tension.connect(music)
  combat.connect(sfx)
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.knee.value = 5
  limiter.ratio.value = 19
  limiter.attack.value = .002
  limiter.release.value = .16
  // A compressor has attack time. Bound even simultaneous transients after it.
  const ceiling = ctx.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => .94 * Math.tanh((i / 2048 - 1) * 1.55))
  music.connect(low).connect(master)
  sfx.connect(master)
  master.connect(limiter).connect(ceiling).connect(ctx.destination)
  return { master, sfx, combat, music, low, stems:{ loom:music, guzheng, tension } }
}

export class AudioEngine {
  private ctx?: AudioContext
  private bus?: ReturnType<typeof buses>
  private glide?: GainNode
  private source?: AudioBufferSourceNode
  private origin = 0
  private beat = 0
  private targets = musicTargets(false,1,false)
  private buffers = new Map<string, AudioBuffer>()
  private paused = false
  private title = true

  constructor(readonly levels: Levels) {}

  unlock() {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext()
      this.bus = buses(ctx)
      this.glide = ctx.createGain()
      this.glide.gain.value = 0
      this.glide.connect(this.bus.combat)
      this.source = this.play('glide', 0, this.glide, ctx.currentTime, true)
      this.origin = ctx.currentTime + .09
      this.update()
      this.fadeStems()
      this.schedule()
      window.setInterval(() => this.schedule(), 45)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  private play(voice: Voice, value: number, into: AudioNode, at: number, loop = false) {
    const ctx = this.ctx!
    const key = voice + ':' + (voice === 'pluck' ? pitch(value) : value)
    let buffer = this.buffers.get(key)
    if (!buffer) {
      const pcm = synth(voice, value)
      buffer = ctx.createBuffer(1, pcm.length, RATE)
      buffer.copyToChannel(pcm, 0)
      if (this.buffers.size >= 96) this.buffers.delete(this.buffers.keys().next().value!)
    }
    this.buffers.delete(key)
    this.buffers.set(key, buffer)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = loop
    if (loop) { src.loopStart = .04; src.loopEnd = 1.46 }
    src.connect(into)
    src.start(at)
    return src
  }

  private schedule() {
    this.beat = scheduleWindow(this.origin, this.beat, this.ctx!.currentTime, (stem, beat, at) => {
      this.play(stem, beat, this.bus!.stems[stem], at)
    })
  }

  adapt(combat: boolean, resonance: number, tension: boolean) {
    const next = musicTargets(combat, resonance, tension)
    if (next.guzheng === this.targets.guzheng && next.tension === this.targets.tension) return
    this.targets = next
    this.fadeStems()
  }

  private fadeStems() {
    if (!this.ctx || !this.bus) return
    const now = this.ctx.currentTime
    this.bus.stems.guzheng.gain.setTargetAtTime(this.targets.guzheng, now, FADE.guzheng)
    this.bus.stems.tension.gain.setTargetAtTime(this.targets.tension, now, FADE.tension)
  }

  update(paused = this.paused, title = this.title) {
    this.paused = paused
    this.title = title
    if (!this.bus || !this.ctx) return
    const now = this.ctx.currentTime
    const { master, music, sfx, mute } = this.levels
    this.bus.master.gain.setTargetAtTime(mute ? 0 : master, now, .018)
    this.bus.music.gain.setTargetAtTime(music * (paused ? .24 : .8), now, .04)
    this.bus.sfx.gain.setTargetAtTime(sfx, now, .02)
    this.bus.combat.gain.setTargetAtTime(paused ? 0 : 1, now, .02)
    this.bus.low.frequency.setTargetAtTime(paused || title ? 550 : 3100, now, .05)
    if (title) this.adapt(false, 1, false)
    if (paused || title) this.glide!.gain.setTargetAtTime(0, now, .01)
  }

  frame(sounds: Sound[], speed: number, tension: number) {
    const ctx = this.ctx
    if (!ctx) return
    let beads = 0
    for (const { cue, value } of sounds) {
      // Let the victory fanfare ring into the results, while combat tails duck.
      if (ceremony.has(cue)) {
        this.play(cue, 0, this.bus!.sfx, ctx.currentTime + (cue==='draft' ? .36 : 0))
        continue
      }
      if (this.paused) continue
      // Stagger a multi-kill along the scale instead of summing identical attacks.
      const offset = cue === 'defeat' ? beads++ : 0
      this.play(cue, value + offset, this.bus!.combat, ctx.currentTime + offset * .032)
    }
    if (this.paused) return
    const intensity = Math.min(1, speed / 325)
    this.glide!.gain.setTargetAtTime(intensity * (.26 + tension * .27), ctx.currentTime, .028)
    this.source!.playbackRate.setTargetAtTime(.74 + intensity * .32 + tension * .23, ctx.currentTime, .04)
  }

  get state() { return this.ctx?.state ?? 'locked' }
}
