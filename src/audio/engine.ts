import { BPM, RATE, pitch, synth, type Voice } from './synthesis'
import type { Sound } from '../game/loom'

export type Levels = { master: number, music: number, sfx: number, mute: boolean }

export function buses(ctx: BaseAudioContext) {
  const master = ctx.createGain(), music = ctx.createGain(), sfx = ctx.createGain()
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
  return { master, sfx, music, low }
}

export class AudioEngine {
  private ctx?: AudioContext
  private bus?: ReturnType<typeof buses>
  private glide?: GainNode
  private source?: AudioBufferSourceNode
  private next = 0
  private beat = 0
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
      this.glide.connect(this.bus.sfx)
      this.source = this.play('glide', 0, this.glide, ctx.currentTime, true)
      this.next = ctx.currentTime + .04
      this.update()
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
      if (this.buffers.size >= 64) this.buffers.delete(this.buffers.keys().next().value!)
      this.buffers.set(key, buffer)
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = loop
    if (loop) { src.loopStart = .04; src.loopEnd = 1.46 }
    src.connect(into)
    src.start(at)
    return src
  }

  private schedule() {
    const now = this.ctx!.currentTime
    if (this.next < now - .2) this.next = now + .015
    while (this.next < now + .18) {
      this.play('loom', this.beat++ % 16, this.bus!.music, this.next)
      this.next += 60 / BPM
    }
  }

  update(paused = this.paused, title = this.title) {
    this.paused = paused
    this.title = title
    if (!this.bus || !this.ctx) return
    const now = this.ctx.currentTime
    const { master, music, sfx, mute } = this.levels
    this.bus.master.gain.setTargetAtTime(mute ? 0 : master, now, .018)
    this.bus.music.gain.setTargetAtTime(music * (paused ? .24 : .8), now, .04)
    this.bus.sfx.gain.setTargetAtTime(paused ? 0 : sfx, now, .02)
    this.bus.low.frequency.setTargetAtTime(paused || title ? 550 : 1700, now, .05)
    if (paused || title) this.glide!.gain.setTargetAtTime(0, now, .01)
  }

  frame(sounds: Sound[], speed: number, tension: number) {
    const ctx = this.ctx
    if (!ctx || this.paused) return
    let beads = 0
    for (const { cue, value } of sounds) {
      // Stagger a multi-kill along the scale instead of summing identical attacks.
      const offset = cue === 'defeat' ? beads++ : 0
      this.play(cue, value + offset, this.bus!.sfx, ctx.currentTime + offset * .032)
    }
    const intensity = Math.min(1, speed / 325)
    this.glide!.gain.setTargetAtTime(intensity * (.26 + tension * .27), ctx.currentTime, .028)
    this.source!.playbackRate.setTargetAtTime(.74 + intensity * .32 + tension * .23, ctx.currentTime, .04)
  }

  get state() { return this.ctx?.state ?? 'locked' }
}
