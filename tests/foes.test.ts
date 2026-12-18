import { describe, expect, it } from 'vitest'
import { STEP } from '../src/core/clock'
import { angle, distance, edgeDistance, length, polar, turn, zero } from '../src/core/geometry'
import { boss, split, type EnemyKind } from '../src/game/foes'
import { Loom, idle, RADIUS } from '../src/game/loom'

const p = (x:number,y:number) => ({ x,y })
const weaving = { ...idle, weave:true }
function advance(g:Loom, count:number, input=idle) {
  for (let i=0; i<count; i++) g.step(input)
}

describe('enemy motion', () => {
  const roster: [EnemyKind,number,number,number][] = [
    ['beetle',52,95,18], ['moth',76,125,20], ['spool',96,68,22], ['warden',145,62,26],
  ]
  it.each(roster)('preserves %s stats, slowed speed and containment', (kind,hp,speed,r) => {
    const g = new Loom(false)
    const e = g.spawnEnemy(kind,p(0,-204))
    expect([e.hp,e.r]).toEqual([hp,r])
    const start = e.p
    g.step(idle)
    expect(distance(e.p,start)).toBeCloseTo(speed*STEP,7)
    const next = e.p
    e.slow = .1
    g.step(idle)
    expect(distance(e.p,next)).toBeCloseTo(speed*.65*STEP,7)
    advance(g,12)
    expect(e.slow).toBe(0)
    g.p = p(0,-377)
    g.invulnerable = 10
    advance(g,600)
    expect(length(e.p)).toBeLessThanOrEqual(RADIUS-r+1e-6)
  })
  it('pursues in a pack and leaves stitches behind the beetles', () => {
    const g = new Loom(false)
    const a = g.beetle(p(-14,-120)), b = g.beetle(p(14,-120))
    advance(g,30)
    expect(distance(a.p,b.p)).toBeGreaterThan(28)
    expect(distance(a.p,g.p)).toBeLessThan(236)
    expect(g.tracks).toHaveLength(2)
  })

  it('gives the first piercing hit on each target full damage, then 45% on repeats from that volley', () => {
    const g = new Loom(false)
    g.p = p(0,300)
    const targets = [g.beetle(p(0,-135)),g.beetle(p(0,-215))]
    for (const y of [-100,-70,-40]) {
      g.needles.push({p:p(0,y),v:p(0,-790),r:3,range:560,hits:new Set(),volleyId:23})
    }
    advance(g,4)
    expect(targets[0].hp).toBeCloseTo(52-22)
    expect(targets[1].hp).toBe(52)
    advance(g,30)
    for (const e of targets) expect(e.hp).toBeCloseTo(52-22*(1+2*.45))
  })
})

describe('Shear Moth', () => {
  function lock() {
    const g = new Loom(false)
    g.p = p(-100,0)
    g.step(weaving)
    g.p = p(100,0)
    const e = g.spawnEnemy('moth',p(0,-110))
    g.step(weaving)
    return {g,e}
  }

  it('requires over 140 units and locks the midpoint along the woven path', () => {
    const g = new Loom(false)
    const e = g.spawnEnemy('moth',p(-222,50))
    for (const point of [p(-80,-80),p(0,-80),p(0,-20)]) {
      g.p = point
      g.step(weaving)
    }
    expect(g.thread?.used).toBe(140)
    expect(e.state).toBe('moving')
    g.p = p(0,40)
    g.step(weaving)
    expect(e.state).toBe('lock')
    expect(e.target).toEqual(p(0,-60))
    g.p = p(42,40)
    g.step(weaving)
    expect(e.target).toEqual(p(0,-60))
    expect(g.sounds.filter(s=>s.cue==='lock')).toHaveLength(1)
  })

  it('warns for 0.55 s, dives at 440, cuts once and jams for 0.45 s without dealing contact damage', () => {
    const {g,e} = lock()
    const start = e.p
    advance(g,65,weaving)
    expect(e.state).toBe('lock')
    g.step(weaving)
    expect(e.state).toBe('lunge')
    expect(e.p).toEqual(start)
    g.step(weaving)
    expect(distance(e.p,start)).toBeCloseTo(440*STEP)
    for (let i=0; i<35 && !g.jam; i++) g.step(weaving)
    expect(g.jam).toBe(.45)
    expect(g.cuts[0].p.y).toBeCloseTo(0)
    expect(g.hp).toBe(5)
    advance(g,53,weaving)
    expect(g.thread).toBeUndefined()
    g.step(weaving)
    expect(g.jam).toBe(0)
    expect(g.thread?.used).toBe(0)
    expect(g.sounds.filter(s=>s.cue==='snip')).toHaveLength(1)
    expect(e.state).toBe('moving')
  })

  it('can snip along a collinear stitch, leaving two free ends for the renderer', () => {
    const g = new Loom(false)
    g.p = p(-100,0)
    g.step({...idle,weave:true})
    g.thread!.extend(p(100,0))
    expect(g.snip(p(-4,1),p(4,1))).toBe(false)
    expect(g.snip(p(-4,0),p(4,0))).toBe(true)
    expect(g.cuts[0].halves.map(half=>half.at(-1))).toEqual([p(-100,0),p(100,0)])
    expect(g.hp).toBe(5)
  })

  it('cannot cut a pinned string and is stunned for 0.65 s after a miss', () => {
    const {g,e} = lock()
    for (let i=0; i<140 && e.state!=='stun'; i++) g.step(idle)
    expect(e.state).toBe('stun')
    expect(e.timer).toBe(.65)
    const stop = e.p
    advance(g,77)
    expect(e.state).toBe('stun')
    expect(e.p).toEqual(stop)
    g.step(idle)
    expect(e.state).toBe('moving')
    expect(g.strings[0].charges).toBe(2)
    expect(g.jam).toBe(0)
  })
})

describe('Spool Weaver and Thimble Warden', () => {
  it('launches four curved needles at 185 u/s that can be converted without catching the weaver', () => {
    const g = new Loom(false)
    g.p = p(-220,0)
    const e = g.spawnEnemy('spool',p(260,0))
    e.cooldown = 0
    g.step(idle)
    expect(g.bullets).toHaveLength(4)
    const direction = angle(g.bullets[0].v)
    advance(g,60)
    for (const b of g.bullets) expect(length(b.v)).toBeCloseTo(185)
    expect(turn(angle(g.bullets[0].v)-direction)).toBeCloseTo(-.12)
    g.cinch([p(127,-92),p(215,-92),p(215,92),p(127,92)])
    expect(g.converted).toBe(4)
    expect(g.bullets).toHaveLength(0)
    expect(e.hp).toBe(96)
    advance(g,220)
    expect(g.bullets).toHaveLength(4)
    expect(length(e.p)).toBeGreaterThan(220)
    expect(length(e.p)).toBeLessThan(306)
  })

  it('reduces needle damage by 75%, then takes 1.5× cinch and needle damage for exactly four seconds', () => {
    const g = new Loom(false)
    g.reduced = true
    g.p = p(0,300)
    const e = g.spawnEnemy('warden',zero)
    function shoot() {
      g.needles.push({ p:e.p, v:polar(0,790), r:3, range:560, hits:new Set() })
      g.step(idle)
    }
    shoot()
    expect(e.hp).toBeCloseTo(145-22*.25)
    expect(g.sounds.some(s=>s.cue==='clink')).toBe(true)
    g.cinch([p(-50,-50),p(50,-50),p(50,50),p(-50,50)])
    expect(e.cracked).toBe(4)
    expect(e.hp).toBeCloseTo(145-22*.25-56*1.15*1.5)
    expect(g.sounds.some(s=>s.cue==='shatter')).toBe(true)
    shoot()
    expect(e.hp).toBeCloseTo(145-22*.25-(56*1.15+22)*1.5)
    advance(g,478)
    expect(e.cracked).toBeGreaterThan(0)
    g.step(idle)
    expect(e.cracked).toBe(0)
    const before = e.hp
    shoot()
    expect(before-e.hp).toBeCloseTo(22*.25)
  })

  it.each([[95,4],[96,5]])('telegraphs the slam and resolves its 95-unit radius at distance %i', (x,hp) => {
    const g = new Loom(false)
    g.p = p(94,0)
    const e = g.spawnEnemy('warden',zero)
    g.step(idle)
    expect(e.state).toBe('slam')
    g.p = p(x,0)
    advance(g,62)
    expect(g.hp).toBe(5)
    g.step(idle)
    expect(g.hp).toBe(hp)
    expect(e.shock).toBeGreaterThan(0)
    expect(g.sounds.some(s=>s.cue==='slam')).toBe(true)
  })
})

describe('Crimson Shears attack cycle', () => {
  it('locks the corridor for 0.75 s, severs a crossing strand and rests for 1.1 s', () => {
    const g = new Loom(false)
    const b = g.boss = boss(1200)
    b.timer = 0
    g.step(idle)
    const initial = b.p
    expect(b.state).toBe('corridor')
    g.p = p(160,-48)
    g.step(weaving)
    g.p = p(-160,-48)
    advance(g,88,weaving)
    expect(b.state).toBe('corridor')
    expect(b.facing).toBeCloseTo(Math.PI/2)
    g.step(weaving)
    expect(b.state).toBe('charge')
    expect(b.p).toEqual(initial)
    expect(g.sounds.some(s=>s.cue==='scissors')).toBe(true)
    for (let i=0; i<100 && b.state==='charge'; i++) g.step(weaving)
    expect(g.sounds.some(s=>s.cue==='snip')).toBe(true)
    expect(b.state).toBe('recover')
    expect(b.timer).toBe(1.1)
    const stop = b.p
    advance(g,131)
    expect(b.state).toBe('recover')
    expect(b.p).toEqual(stop)
    g.step(idle)
    expect(b.state).toBe('orbit')
  })

  it('orbits three sentinels, fires circular volleys, and never summons above two adds', () => {
    const g = new Loom(false)
    const b = g.boss = boss(1200)
    b.state = 'orbit'
    b.timer = 1
    g.spawnEnemy('moth',p(-140,80))
    g.step(idle)
    expect(b.sentinels).toHaveLength(3)
    expect(g.bullets).toHaveLength(9)
    const start = b.sentinels[0]
    advance(g,119)
    expect(distance(b.sentinels[0],start)).toBeGreaterThan(10)
    expect(b.state).toBe('summon')
    expect(g.enemies.map(e=>e.kind)).toEqual(['moth','moth'])
    b.state = 'orbit'
    b.timer = 0
    g.step(idle)
    expect(g.enemies).toHaveLength(2)
  })

  it('keeps the exposed core between both moving blades and pauses the dance during stagger', () => {
    const g = new Loom(false)
    const b = g.boss = boss(1200)
    g.invulnerable = 10
    b.p = p(0,-302)
    b.sentinels = [zero]
    split(g,b)
    expect(b.sentinels).toHaveLength(0)
    expect(b.transition).toBeGreaterThan(0)
    for (let i=0; i<440; i++) {
      g.step(idle)
      expect(edgeDistance(b.p,...b.blades)).toBeCloseTo(0)
      for (const q of b.blades) expect(length(q)).toBeLessThan(RADIUS-40)
    }
    expect(b.transition).toBe(0)
    const before = b.blades.slice()
    b.stagger = .48
    advance(g,55)
    expect(b.blades).toEqual(before)
    advance(g,5)
    expect(b.blades).not.toEqual(before)
  })
})
