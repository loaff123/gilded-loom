import { describe, expect, it } from 'vitest'
import { angle, distance, length, zero } from '../src/core/geometry'
import { Loom, idle } from '../src/game/loom'
import { sovereignBonus, type Relic } from '../src/game/relics'

const p = (x:number,y:number) => ({x,y})
const loop = [p(-80,-80),p(80,-80),p(80,80),p(-80,80)]
const weaving = { ...idle, weave:true }
const dash = { ...idle, dash:true, move:p(0,-1) }

function loom(...relics:Relic[]) {
  const g = new Loom(false)
  g.reduced = true
  g.relics = relics
  g.p = p(0,80)
  return g
}
function tick(g:Loom,n:number) {
  for (let i=0;i<n;i++) g.step(idle)
}
function pin(g:Loom,y=0) {
  g.resolve({kind:'string',a:p(-120,y),b:p(120,y)})
}
function shots(g:Loom,n:number) {
  for (let i=0;i<n;i++) g.bullets.push({p:p(i,0),r:6,v:zero})
}

describe('nine embroidery relics',()=>{
  it('Double Stitch repeats the same polygon once after 450 ms and checks occupants again',()=>{
    const g = loom('double_stitch')
    g.p = p(0,260)
    const e = g.beetle(zero)
    e.hp = 300
    g.cinch(loop)
    const first = 56*1.15
    expect(e.hp).toBeCloseTo(300-first)
    tick(g,53)
    expect(e.hp).toBeCloseTo(300-first)
    const newcomer = g.beetle(p(-30,-30))
    shots(g,1)
    g.step(idle)
    expect(e.hp).toBeCloseTo(300-first*1.55)
    expect(newcomer.hp).toBeCloseTo(52-first*.55)
    expect(g.converted).toBe(1)
    expect(g.echoes).toHaveLength(0)
    expect(g.loops).toBe(1)
    tick(g,54)
    expect(e.hp).toBeCloseTo(300-first*1.55)
  })

  it('Gilded Barbs applies 14 DPS and 35% slow only to foes touching live silk',()=>{
    const g = loom('gilded_barbs')
    g.p = p(-100,0)
    g.step(weaving)
    g.p = p(100,0)
    g.thread!.extend(g.p)
    const e = g.beetle(zero), bystander = g.beetle(p(0,90))
    g.step(weaving)
    expect(e.hp).toBeCloseTo(52-14/120)
    expect(length(e.p)).toBeCloseTo(95*.65/120)
    expect(bystander.hp).toBe(52)
    expect(bystander.slow).toBe(0)
    g.step(idle)
    expect(g.strings).toHaveLength(1)
    expect(e.hp).toBeCloseTo(52-14/120)
  })

  it('Gilded Barbs slows the charge without changing the corridor warning timer',()=>{
    const g = loom('gilded_barbs')
    g.act = 5
    g.beginWave()
    const b = g.boss!
    b.state = 'corridor'
    b.timer = 1/120
    g.p = p(-100,b.p.y)
    g.step(weaving)
    g.p = p(100,b.p.y)
    g.thread!.extend(g.p)
    expect(b.state).toBe('charge')
    const y = b.p.y
    g.step(weaving)
    expect(b.hp).toBeCloseTo(1200-14/120)
    expect(b.p.y-y).toBeCloseTo(660*.65/120)
    expect(g.jam).toBe(.45)
  })

  it('Resonant Loom chain-plucks at 280 units exactly without recursion or double charges',()=>{
    const g = loom('resonant_loom')
    pin(g)
    pin(g,-280)
    pin(g,281)
    g.step(dash)
    tick(g,17)
    expect(g.plucks).toBe(2)
    expect(g.needles).toHaveLength(8)
    expect(g.strings.map(s=>s.charges)).toEqual([1,1,2])
    expect(g.cooldown).toBeCloseTo(.85*.75-17/120)
  })

  it.each([false,true])('caps a three-string Resonant Loom dash at 25% with Koto = %s',koto=>{
    const g = loom('resonant_loom','quicksilver_bobbin')
    if (koto) g.relics.push('koto_harmonics')
    for (const y of [0,-100,-200]) pin(g,y)
    g.step(dash)
    tick(g,17)
    expect(g.plucks).toBe(3)
    expect(g.cooldown).toBeCloseTo(.55*.75-17/120)
    for (const id of [1,2,3]) {
      const fan = g.needles.filter(n=>n.volleyId===id)
      expect(fan).toHaveLength(id===1 ? (koto?8:5) : (koto?5:3))
      for (const n of fan) {
        expect(n.damage).toBeCloseTo(id===1 ? 22 : 15.4)
        expect(n.seeking).toBe(koto)
      }
    }
  })

  it('applies a fresh first hit per chained volley before reducing follow-up hits',()=>{
    const g = loom('resonant_loom')
    pin(g)
    pin(g,-12)
    pin(g,-24)
    const e = g.spawnEnemy('spool',p(0,-24))
    e.hp = 240
    g.step(dash)
    tick(g,17)
    expect(g.needles.every(n=>n.hits.has(e.id))).toBe(true)
    expect(e.hp).toBeCloseTo(240-22*(1+4*.45)-2*15.4*(1+2*.45))
  })

  it('Silk Magnet closes at 58, releases at 90 and extends only bullet capture by 45',()=>{
    const g = loom('silk_magnet')
    g.p = zero
    g.step(weaving)
    const t = g.thread!
    for (const v of [p(120,0),p(120,-120),p(0,-120),p(0,-91)]) expect(t.extend(v)).toBeUndefined()
    expect(t.ready).toBe(false)
    expect(t.extend(p(0,-90))).toBeUndefined()
    expect(t.release().kind).toBe('cinch')
    expect(t.extend(p(0,-59))).toBeUndefined()
    expect(t.extend(p(0,-58))?.kind).toBe('cinch')
    for (const x of [128,129]) g.bullets.push({p:p(x,0),r:6,v:zero})
    const outside = g.beetle(p(105,0))
    g.cinch(loop)
    expect(outside.hp).toBe(52)
    expect(g.bullets.map(b=>b.p.x)).toEqual([129])
    expect(g.converted).toBe(1)
  })

  it('Quicksilver Bobbin places one 140-unit string at dash end, also at the rim',()=>{
    for (const start of [zero,p(377,0)]) {
      const g = loom('quicksilver_bobbin')
      g.p = start
      g.step(dash)
      expect(g.cooldown).toBe(.55)
      tick(g,16)
      expect(g.strings).toHaveLength(0)
      tick(g,1)
      expect(g.strings).toHaveLength(1)
      const line = g.strings[0]
      expect(distance(line.a,line.b)).toBeCloseTo(140)
      expect(line.b).toEqual(g.p)
      expect(length(line.a)).toBeLessThanOrEqual(390)
      expect(g.plucks).toBe(0)
      tick(g,49)
      expect(g.cooldown).toBe(0)
    }
  })

  it('Crimson Velvet heals at the group thresholds, then wards up to twice before HP loss',()=>{
    const g = loom('crimson_velvet')
    g.hp = 3
    g.beetle(zero)
    shots(g,4)
    g.cinch(loop)
    expect(g.hp).toBe(3)
    for (let i=0;i<3;i++) g.beetle(p(i,0))
    g.cinch(loop)
    expect(g.hp).toBe(4)
    for (const wards of [0,1,2,2]) {
      shots(g,5)
      g.cinch(loop)
      expect([g.hp,g.wards]).toEqual([5,wards])
    }
    for (const expected of [[5,1],[5,0],[4,0]]) {
      g.hit(zero)
      expect([g.hp,g.wards]).toEqual(expected)
      tick(g,120)
    }
  })

  it('Brocade Nova fires six radial 22-damage needles per cinch kill and pierces through a pair',()=>{
    const g = loom('brocade_nova')
    g.beetle(zero)
    const pair = [g.beetle(p(115,0)),g.beetle(p(175,0))]
    g.cinch(loop)
    expect(g.needles).toHaveLength(6)
    g.needles.forEach((n,i)=>{
      expect(n.nova).toBe(true)
      expect(n.damage).toBe(22)
      expect(n.v.x).toBeCloseTo(790*Math.cos(i*Math.PI/3))
      expect(n.v.y).toBeCloseTo(790*Math.sin(i*Math.PI/3))
    })
    tick(g,28)
    expect(pair.map(e=>e.hp)).toEqual([30,30])
    const h = loom('brocade_nova')
    h.beetle(zero)
    h.beetle(p(15,0))
    h.cinch(loop)
    expect(h.needles).toHaveLength(12)
  })

  it('Koto Harmonics extends lifetime to 7.2 s, grants three charges and homes all eight needles',()=>{
    const g = loom('koto_harmonics')
    pin(g)
    expect(g.strings[0]).toMatchObject({charges:3,life:7.2})
    g.step(dash)
    tick(g,17)
    expect(g.strings[0].charges).toBe(2)
    expect(g.needles).toHaveLength(8)
    expect(g.needles.every(n=>n.seeking)).toBe(true)
    const needle = g.needles[4]
    const before = angle(needle.v)
    // Keep the clock running even if the homing target survives the volley.
    g.invulnerable = 8
    g.beetle(p(75,-180))
    g.step(idle)
    expect(angle(needle.v)).toBeGreaterThan(before)
    tick(g,844)
    expect(g.strings).toHaveLength(1)
    g.step(idle)
    expect(g.strings).toHaveLength(0)
    expect(g.time).toBeCloseTo(7.2)
  })

  it('Sovereign Thread increases spool by 45% and scales cinch damage with area and Resonance up to 75%',()=>{
    const g = loom('sovereign_thread')
    g.step(weaving)
    expect(g.thread!.capacity).toBe(1740)
    expect(sovereignBonus(50000,1)).toBeLessThan(sovereignBonus(100000,1))
    expect(sovereignBonus(50000,1)).toBeLessThan(sovereignBonus(50000,4))
    expect(sovereignBonus(300000,8)).toBe(.75)
    const e = g.spawnEnemy('spool',zero)
    g.resonance = 8
    g.cinch([p(-250,-250),p(250,-250),p(250,250),p(-250,250)])
    expect(e.hp).toBeCloseTo(96-56*1.75)
  })
})
