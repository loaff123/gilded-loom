import { expect, it, describe } from 'vitest'
import { Clock, STEP } from '../src/core/clock'
import { length, zero } from '../src/core/geometry'
import { Loom, idle, cinchDamage, type Controls } from '../src/game/loom'
import { DASH_CD, wavePoint, volleyAngle } from '../src/game/thread'

const p = (x: number, y: number) => ({x,y})
const square = [p(-80,-80),p(80,-80),p(80,80),p(-80,80)]
function advance(g: Loom, n: number, controls: Controls = idle) {
  for (let i=0; i<n; i++) g.step(controls)
}
function harp() {
  const g = new Loom(false)
  g.resolve({kind:'string',a:p(-150,0),b:p(150,0)})
  g.p = p(0,80)
  return g
}
const up = { ...idle, dash:true, move:p(0,-1) }

describe('cinch', () => {
  it('converts only enclosed shots, refunds, scores at prior resonance and stamps the centroid', () => {
    const g = new Loom(false)
    g.cooldown = DASH_CD
    g.resonance = 2
    for (const x of [0,20,40,60,83,84]) g.bullets.push({p:p(x,12), v:zero,r:6})
    g.cinch(square)
    expect(g.bullets.map(b=>b.p.x)).toEqual([84])
    expect(g.converted).toBe(5)
    expect(g.score).toBe(150)
    expect(g.resonance).toBe(4)
    expect(g.cooldown).toBeCloseTo(.425)
    expect(g.stamps[0].p).toEqual(zero)
    expect(g.freeze).toBe(.06)
    advance(g,300)
    expect(g.washes).toHaveLength(0)
    expect(g.stamps).toHaveLength(1)
  })
  it('applies the group and compact multipliers with a 7-target cap', () => {
    expect(cinchDamage(1,28001)).toBe(56)
    expect(cinchDamage(1,28000)).toBeCloseTo(64.4)
    expect(cinchDamage(2,28001)).toBe(70)
    expect(cinchDamage(7,28001)).toBe(140)
    expect(cinchDamage(17,28001)).toBe(140)
    const g = new Loom(false)
    for (const x of [0,40,89,90]) g.beetle(p(x,0)).hp = 130
    g.cinch(square)
    expect(g.enemies[0].hp).toBeCloseTo(130-56*1.5*1.15)
    expect(g.enemies[3].hp).toBe(130)
    expect(g.stamps).toHaveLength(1)
  })
  it('unwinds small loops, accepts exactly 1800 and counts a finishing kill', () => {
    const g = new Loom(false)
    g.reduced = true
    g.beetle(p(12,10))
    g.cinch([zero,p(60,0),p(0,59)])
    expect(g.loops).toBe(0)
    g.cinch([zero,p(60,0),p(0,60)])
    expect(g.enemies).toHaveLength(0)
    expect(g.stamps).toHaveLength(1)
    expect(g.freeze).toBe(0)
  })
  it('closes a loop entirely from moving controls and prevents replanting while held', () => {
    const g = new Loom(false)
    g.p = zero
    g.beetle(p(60,60))
    for (const move of [p(1,0),p(0,1),p(-1,0),p(0,-1)])
      advance(g,64,{ move, weave:true, dash:false })
    expect(g.loops).toBe(1)
    expect(g.enemies).toHaveLength(0)
    expect(g.thread).toBeUndefined()
  })
})

describe('pin and pluck', () => {
  it('creates from movement and release, fades the oldest, expires after 4.8s', () => {
    const g = new Loom(false)
    advance(g,62,{move:p(1,0),dash:false,weave:true})
    g.step(idle)
    expect(g.strings[0].life).toBe(4.8)
    for (let i=0; i<3; i++) g.resolve({kind:'string',a:p(i,0),b:p(0,100)})
    expect(g.strings).toHaveLength(3)
    expect(g.fading).toHaveLength(1)
    advance(g,576)
    expect(g.strings).toHaveLength(0)
  })
  it('dashes 160 in .15s with i-frames, one crossing, five needles and a 25% refund', () => {
    const g = harp()
    g.step(up)
    advance(g,17)
    expect(g.p.y).toBeCloseTo(-80)
    expect(g.dashTime).toBe(0)
    expect(g.invulnerable).toBeGreaterThan(0)
    expect(g.cooldown).toBeCloseTo(DASH_CD*.75 - 17*STEP)
    expect(g.plucks).toBe(1)
    expect(g.strings[0].charges).toBe(1)
    expect(g.needles).toHaveLength(5)
    expect(length(g.needles[0].v)).toBeCloseTo(790)
    expect(g.needles.every(n=>n.v.y<0)).toBe(true)
    expect(Math.atan2(g.needles[4].v.x,-g.needles[4].v.y)).toBeCloseTo(22*Math.PI/180)
    advance(g,64)
    g.step({...up,move:p(0,1)})
    advance(g,17)
    expect(g.plucks).toBe(2)
    expect(g.strings.length).toBe(0)
    expect(g.fading[0].charges).toBe(0)
  })
  it('limits magnetism to the nearest forward target and ten degrees', () => {
    const g = harp()
    expect(volleyAngle(g.strings[0],zero,p(0,-1),[p(-1,1),p(20,-10),p(-30,-20)]))
      .toBeCloseTo(-Math.PI/2 + Math.PI/18)
  })
  it('does not trigger on foot and leaves the ends of a vibrating string fixed', () => {
    const g = harp()
    advance(g,55,{...up,dash:false})
    expect(g.plucks).toBe(0)
    const line = g.strings[0]
    line.vibration = 0
    expect(wavePoint(line,0)).toEqual(line.a)
    expect(wavePoint(line,.5).y).toBeCloseTo(18)
    line.vibration = .55
    expect(wavePoint(line,.5).y).toBe(0)
  })
  it('applies one full hit and four 45% hits to a single target in a point-blank volley',()=>{
    const g = harp()
    const target = g.spawnEnemy('spool',p(0,-20))
    g.step(up)
    advance(g,17)
    expect(g.needles).toHaveLength(5)
    expect(g.needles.every(n=>n.volleyId===1 && n.hits.has(target.id))).toBe(true)
    expect(target.hp).toBeCloseTo(96-22-4*9.9)
  })
  it('gives each target a full first hit across a fan and resets on the next volley',()=>{
    const g = harp()
    g.step(up)
    advance(g,9)
    expect(g.plucks).toBe(1)
    // At 240 units the five lanes are wider apart than a beetle.
    const beetles = g.needles.map(n=>g.beetle(p(n.v.x*240/790,n.v.y*240/790)))
    advance(g,42)
    for (const e of beetles) expect(e.hp).toBeCloseTo(52-22)
    advance(g,31)
    g.step({...up,move:p(0,1)})
    advance(g,17)
    expect(g.needles).toHaveLength(5)
    expect(g.needles.every(n=>n.volleyId===2)).toBe(true)
  })
  it('only refunds once even if a dash directly crosses three separate strings on different ticks',()=>{
    const g = harp()
    for (const y of [-60,60]) g.resolve({kind:'string',a:p(-150,y),b:p(150,y)})
    g.step(up)
    advance(g,17)
    expect(g.plucks).toBe(3)
    expect(g.needles).toHaveLength(15)
    expect(g.cooldown).toBeCloseTo(DASH_CD*.75-17*STEP)
  })
  it('pierces multiple beetles exactly once per needle for 22', () => {
    const g = new Loom(false)
    g.p = p(0,300)
    g.beetle(p(0,-60)); g.beetle(p(0,-140))
    g.needles.push({p:zero,v:p(0,-790),r:3,range:560,hits:new Set()})
    advance(g,29)
    expect(g.enemies.map(e=>e.hp)).toEqual([30,30])
  })
})

it('is identical at 30 and 144 Hz, keeps the player inside and launches the practice fan', () => {
  function play(fps: number) {
    const g = new Loom(), clock = new Clock()
    for (let i=0; i<fps*3; i++) clock.advance(1/fps,()=>g.step({...idle,move:p(1,1)}))
    return g
  }
  const game = play(30)
  expect(length(game.p)).toBeCloseTo(377)
  expect(game.bullets).toHaveLength(5)
  expect(JSON.stringify(game)).toBe(JSON.stringify(play(144)))
})

it('advances the two sandbox waves and keeps petals safe for one second after a hit', () => {
  const g = new Loom()
  expect(g.enemies).toHaveLength(3)
  g.beetle(g.p)
  advance(g,20)
  expect(g.hp).toBe(4)
  const sweep = square.map(q=>p(q.x*5,q.y*5))
  g.cinch(sweep)
  advance(g,162)
  expect(g.enemies).toHaveLength(6)
  g.cinch(sweep)
  advance(g,162)
  expect(g.draft).toHaveLength(3)
  expect(g.result).toBeNull()
})

it('dissolves stray practice shots when the last target falls without counting them as conversions', () => {
  const g = new Loom()
  g.hp = 1
  g.bullets.push({p:g.p, v:zero, r:7})
  g.cinch([p(-260,-320),p(260,-320),p(260,-50),p(-260,-50)])
  advance(g,12)
  expect(g.enemies).toHaveLength(0)
  expect(g.bullets).toHaveLength(0)
  expect(g.hp).toBe(1)
  expect(g.converted).toBe(0)
})

it('clears both waves through movement and weave input alone', () => {
  const g = new Loom()
  const keys = [p(1,0),p(0,-1),p(-1,0),p(0,1)]
  for (let round=0; round<9 && !g.result && !g.draft.length; round++) {
    for (const move of keys) advance(g,94,{move,weave:true,dash:false})
    g.step({...idle,move:keys[0]})
  }
  expect(g.draft).toHaveLength(3)
  expect(g.result).toBeNull()
  expect(g.wave).toBe(2)
  expect(g.hp).toBeGreaterThan(0)
  expect(g.converted).toBeGreaterThan(0)
  expect(g.stamps.length).toBeGreaterThanOrEqual(2)
})

it('pins and plucks via controls only, including when the crossing falls between steps', () => {
  const g = new Loom(false)
  advance(g,96,{move:p(1,0),weave:true,dash:false})
  advance(g,51,{...idle,move:p(-1,-1)})
  g.step({...up,move:p(0,1)})
  advance(g,17)
  expect(g.plucks).toBe(1)
  expect(g.strings[0].charges).toBe(1)
  expect(g.needles).toHaveLength(5)
})
