import { expect, it } from 'vitest'
import { mkdirSync, writeFileSync } from 'node:fs'
import { RATE, synth, pitch } from '../src/audio/synthesis'

const samples = [
  ['pin'], ['glide'], ['snap'], ['cinch',1], ['grand',6], ['latch'],
  ['pluck',100], ['pluck',700], ['dash'], ['hit'], ['defeat',4], ['convert',5], ['hurt'],
  ...Array.from({length:16},(_,i)=>['loom',i]),
]

function frequency(data) {
  // Estimate the fundamental from positive zero crossings of the decaying tail.
  const peaks = []
  for (let i = .24 * RATE; i < .85 * RATE; i++)
    if (data[i-1] < 0 && data[i] >= 0) peaks.push(i)
  return RATE * (peaks.length-1) / (peaks.at(-1)-peaks[0])
}

it('renders finite, audible, bounded PCM and a mono 16-bit audition reel', () => {
  const parts = []
  let maxPeak = 0, minRms = Infinity
  for (const [name,value] of samples) {
    const data = synth(name,value)
    expect(data.every(Number.isFinite), name).toBe(true)
    const rms = Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)
    const peak = data.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
    expect(peak,name).toBeLessThan(.95)
    expect(rms,name).toBeGreaterThan(.002)
    minRms = Math.min(rms,minRms)
    maxPeak = Math.max(peak,maxPeak)
    if (name !== 'loom') parts.push(data,new Float32Array(.12*RATE))
  }
  const beat = new Float32Array(RATE*10)
  for (let i=0; i<16; i++) {
    const d = synth('loom',i)
    const offset = Math.round(i*RATE*60/112)
    d.forEach((x,k)=>{ beat[offset+k]+=x })
  }
  parts.push(beat)
  const size = parts.reduce((n,d)=>n+d.length*2,0)
  const wav = Buffer.alloc(44+size)
  wav.write('RIFF'); wav.writeUInt32LE(size+36,4); wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(RATE,24); wav.writeUInt32LE(2*RATE,28)
  wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34)
  wav.write('data',36); wav.writeUInt32LE(size,40)
  let at = 44
  for (const d of parts) for (const x of d) at = wav.writeInt16LE(Math.round(32767*x),at)
  mkdirSync('qa/audio',{recursive:true})
  writeFileSync('qa/audio/m1_audition.wav',wav)
  console.info({voices:samples.length,maxPeak,minRms})
})

it('tunes the actual Karplus-Strong output inversely across D4–A5', () => {
  const short = frequency(synth('pluck',90))
  const long = frequency(synth('pluck',720))
  console.info({short,long})
  expect(Math.abs(short-880)).toBeLessThan(10)
  expect(Math.abs(long-293.665)).toBeLessThan(3)
  expect(new Set(Array.from({length:631},(_,k)=>pitch(90+k))).size).toBe(9)
  const reference = synth('pluck',280)
  expect(synth('pluck',280).every((v,i)=>reference[i]===v)).toBe(true)
})
