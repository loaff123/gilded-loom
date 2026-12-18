import { expect, it } from 'vitest'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { BEAT, BPM, RATE, STEMS, synth, pitch } from '../src/audio/synthesis'
import { FADE, musicTargets, scheduleWindow } from '../src/audio/engine'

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

function measure(data, name) {
  expect(data.every(Number.isFinite), name).toBe(true)
  const rms = Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)
  const peak = data.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
  expect(peak,name).toBeLessThan(.95)
  expect(rms,name).toBeGreaterThan(.002)
  return { peak, rms }
}

it('renders finite, audible, bounded PCM and a mono 16-bit audition reel', () => {
  const parts = []
  let maxPeak = 0, minRms = Infinity
  for (const [name,value] of samples) {
    const data = synth(name,value)
    const { rms, peak } = measure(data, name)
    minRms = Math.min(rms,minRms)
    maxPeak = Math.max(peak,maxPeak)
    if (name !== 'loom') parts.push(data,new Float32Array(.12*RATE))
  }
  const beat = new Float32Array(RATE*10)
  for (let i=0; i<16; i++) {
    const d = synth('loom',i)
    const offset = Math.round(i*RATE*BEAT)
    d.forEach((x,k)=>{ beat[offset+k]+=x })
  }
  parts.push(beat)
  if (!existsSync('qa/audio/m1_audition.wav')) writeAudition(parts, 'qa/audio/m1_audition.wav')
  console.info({voices:samples.length,maxPeak,minRms})
})

function writeAudition(parts, path) {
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
  writeFileSync(path,wav)
}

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

it('schedules all three stems at the same absolute times and skips missed beats after backgrounding', () => {
  expect(BPM).toBe(112)
  const events = []
  const emit = (stem, beat, at) => events.push({ stem, beat, at })
  let next = 0
  for (let tick=0; tick<385; tick++) next = scheduleWindow(.09,next,tick*.045,emit)
  expect(next).toBeGreaterThan(32)
  expect(events.length).toBe(next * 3)
  for (let i=0; i<next; i++) {
    expect(events.slice(i*3,i*3+3)).toEqual(STEMS.map(stem=>({
      stem, beat:i%16, at:.09+i*BEAT,
    })))
  }
  const later = .09 + 1120*BEAT
  expect(scheduleWindow(.09,next,later-.06,emit)).toBe(1121)
  expect(events).toHaveLength((next+1)*3)
  expect(events.at(-1)).toEqual({stem:'tension',beat:0,at:later})
})

it('fades in the arpeggio on combat or resonance and reserves bowed tension for climaxes', () => {
  expect(musicTargets(false,1,false)).toEqual({guzheng:0,tension:0})
  const entering = musicTargets(true,1,false)
  expect(entering.guzheng).toBeGreaterThan(0)
  expect(entering.tension).toBe(0)
  expect(musicTargets(false,2,false).guzheng).toBeGreaterThan(entering.guzheng)
  const peak = musicTargets(true,8,true)
  expect(peak.guzheng).toBeGreaterThan(musicTargets(true,2,false).guzheng)
  expect(peak.tension).toBeGreaterThan(0)
  expect(peak).toEqual(musicTargets(true,99,true))
  for (const period of Object.values(FADE)) expect(period).toBeGreaterThan(.1)
})

it('verifies M2 cues and every stem beat and exports a layered 112 BPM audition', () => {
  const effects = ['lock','snip','volley','clink','shatter','slam','scissors','phase','clear','draft','pick','victory']
  const parts = []
  const diagnostics = []
  for (const name of effects) {
    const data = synth(name)
    if (name==='lock') expect(data.length/RATE).toBeCloseTo(.55,4)
    diagnostics.push(measure(data,name))
    parts.push(data,new Float32Array(.11*RATE))
  }
  const total = Math.ceil((32*BEAT+1.55)*RATE)
  const tracks = {}
  for (const stem of STEMS) {
    const track = tracks[stem] = new Float32Array(total)
    for (let beat=0; beat<16; beat++) {
      const clip = synth(stem,beat)
      diagnostics.push(measure(clip,stem+' '+beat))
      for (const index of [beat,beat+16]) {
        const offset = Math.round(index * BEAT * RATE)
        clip.forEach((x,k)=>{ track[offset+k]+=x })
      }
    }
    measure(track,stem)
  }
  // Two passes through the bass cycle, with Web Audio setTargetAtTime's
  // exponential approach reproduced sample-by-sample on the dry stems.
  const mix = new Float32Array(total)
  const pluckStep = 1-Math.exp(-1/(RATE*FADE.guzheng))
  const bowStep = 1-Math.exp(-1/(RATE*FADE.tension))
  let plucks = 0, bows = 0
  for (let bar=0; bar<=8; bar++) {
    const levels = musicTargets(bar>0 && bar<7, [1,1,3,5,8,6,2,1,1][bar], bar>=3 && bar<6)
    const end = Math.min(total,Math.round((bar+1)*4*BEAT*RATE))
    for (let i=Math.round(bar*4*BEAT*RATE); i<end; i++) {
      plucks += (levels.guzheng-plucks)*pluckStep
      bows += (levels.tension-bows)*bowStep
      mix[i] = tracks.loom[i]+plucks*tracks.guzheng[i]+bows*tracks.tension[i]
    }
  }
  expect(mix.subarray(0,Math.round(4*BEAT*RATE)).every((x,i)=>x===tracks.loom[i])).toBe(true)
  const mixed = measure(mix,'three-layer mix')
  console.info({cases:diagnostics.length,minRms:Math.min(...diagnostics.map(d=>d.rms)),
    maxPeak:Math.max(...diagnostics.map(d=>d.peak)),mixed})
  parts.push(mix)
  writeAudition(parts,'qa/audio/m2_audition.wav')
})
