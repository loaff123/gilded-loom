import { describe, expect, it } from 'vitest'
import { zero } from '../src/core/geometry'
import { split } from '../src/game/foes'
import { Loom, idle } from '../src/game/loom'

const p = (x:number,y:number) => ({ x,y })
const box = (left:number,right:number,top=-35,bottom=35) => [
  p(left,top),p(right,top),p(right,bottom),p(left,bottom),
]

function actFive() {
  const g = new Loom(false)
  g.act = 5
  g.reduced = true
  g.beginWave()
  return {g,b:g.boss!}
}

function exposed() {
  const {g,b} = actFive()
  b.hp = 600
  b.p = zero
  split(g,b)
  b.transition = 0
  b.spin = 0
  b.blades = [p(152,0),p(-152,0)]
  return {g,b}
}

function needle(g:Loom, x:number, y:number, nova=false, volleyId?:number) {
  g.needles.push({ p:p(x,y), v:p(0,790), r:3, range:560, hits:new Set(), nova, volleyId })
}

describe('The Crimson Shears damage and victory', () => {
  it.each([601,600,599])('checks the inclusive phase threshold at %i HP on an actual needle hit', hp => {
    const {g,b} = actFive()
    expect([b.hp,b.maxHp,b.phase]).toEqual([1200,1200,1])
    b.hp = hp+22
    needle(g,0,-205)
    g.step(idle)
    expect(b.hp).toBe(hp)
    expect(b.phase).toBe(hp>600?1:2)
    expect(b.stagger).toBe(0)
    expect(g.sounds.filter(s=>s.cue==='phase')).toHaveLength(hp>600?0:1)
    expect(g.bursts.some(s=>s.kind==='phase')).toBe(hp<=600)
    for (let i=0; i<20; i++) g.step(idle)
    expect(b.hp).toBe(hp)
  })

  it.each([
    {part:'core only',left:-45,right:45,critical:false},
    {part:'blade only',left:110,right:190,critical:false},
    {part:'left blade and core',left:-190,right:25,critical:true},
    {part:'right blade and core',left:-25,right:190,critical:true},
    {part:'both blades and core',left:-180,right:180,critical:true},
  ])('scores one cinch for $part', ({left,right,critical}) => {
    const {g,b} = exposed()
    g.cinch(box(left,right))
    expect(600-b.hp).toBeCloseTo(56*1.15*(critical?1.6:1))
    expect(b.stagger>0).toBe(critical)
    expect(g.bursts.filter(f=>f.kind==='critical')).toHaveLength(critical?1:0)
  })

  it.each([
    {part:'bare core',x:0,y:-39,nova:false,damage:22*1.6},
    {part:'seam between the core and blade',x:75,y:-4,nova:false,damage:22*1.6},
    {part:'outer blade',x:165,y:-25,nova:false,damage:22},
    {part:'Nova at the core',x:0,y:-39,nova:true,damage:22},
    {part:'Nova crossing the seam',x:75,y:-4,nova:true,damage:0},
    {part:'outside the seam',x:215,y:-4,nova:false,damage:0},
  ])('resolves a single piercing needle at $part', ({x,y,nova,damage}) => {
    const {g,b} = exposed()
    needle(g,x,y,nova)
    g.step(idle)
    expect(600-b.hp).toBeCloseTo(damage)
    expect(b.stagger>0).toBe(damage>22)
  })

  it.each([1,3])('preserves the original damage scale of each of %i blade grazes when upgrading at the seam', count => {
    const {g,b} = exposed()
    const damage = 22*(1+(count-1)*.45)
    for (let i=0; i<count; i++) needle(g,125+i,-18,false,17)
    g.step(idle)
    expect(600-b.hp).toBeCloseTo(damage)
    expect(b.stagger).toBe(0)
    for (let i=0; i<5; i++) g.step(idle)
    expect(b.stagger).toBeGreaterThan(0)
    expect(600-b.hp).toBeCloseTo(damage*1.6)
    expect(g.bursts.filter(f=>f.kind==='critical')).toHaveLength(1)
    for (let i=0; i<70; i++) g.step(idle)
    expect(600-b.hp).toBeCloseTo(damage*1.6)
    expect(g.sounds.filter(s=>s.cue==='shatter')).toHaveLength(1)
  })

  it('keeps unhinging through an immediate stagger without drifting the core', () => {
    const {g,b} = actFive()
    b.hp = 600
    b.p = zero
    split(g,b)
    const spread = b.blades[0].y
    needle(g,0,-39)
    for (let i=0;i<20;i++) g.step(idle)
    expect(b.stagger).toBeGreaterThan(0)
    expect(b.p).toEqual(zero)
    expect(b.blades[0].y).toBeGreaterThan(spread)
  })

  it('counts both phases as one target and restores full damage for the next volley', () => {
    const {g,b} = actFive()
    b.hp = 622
    needle(g,0,-205,false,17)
    needle(g,0,-220,false,17)
    needle(g,0,-235,false,18)
    g.step(idle)
    expect([b.hp,b.phase]).toEqual([600,2])
    for (let i=0; i<12; i++) g.step(idle)
    expect(600-b.hp).toBeCloseTo(22*(.45+1)*1.6)
    expect(g.sounds.filter(s=>s.cue==='phase')).toHaveLength(1)
  })

  it.each([5,8])('scales repeat Critical Unravel hits from a live %i-needle dash-pluck volley', count => {
    const {g,b} = exposed()
    if (count===8) g.relics.push('koto_harmonics')
    g.p = p(0,-174)
    g.resolve({kind:'string',a:p(-150,-100),b:p(150,-100)})
    g.step({...idle,move:p(0,1),dash:true})
    for (let i=0; i<36; i++) g.step(idle)
    expect(g.plucks).toBe(1)
    expect(g.needles).toHaveLength(count)
    expect(g.needles[0].volleyId).toBeTypeOf('number')
    expect(new Set(g.needles.map(n=>n.volleyId)).size).toBe(1)
    expect(600-b.hp).toBeCloseTo(22*(1+(count-1)*.45)*1.6)
    expect(b.stagger).toBeGreaterThan(0)
    expect(g.bursts.filter(f=>f.kind==='critical')).toHaveLength(1)
  })

  it('defeats both phases from 1200 HP, clears threats and permanently keeps the Peony below the title', () => {
    const {g,b} = actFive()
    const path = box(-125,125,-248,-64)
    for (let i=0; i<10; i++) g.cinch(path)
    expect([b.hp,b.phase]).toEqual([640,1])
    g.cinch(path)
    expect([b.hp,b.phase]).toEqual([584,2])
    g.spawnEnemy('moth',p(270,0))
    g.bullets.push({p:p(-330,0),v:p(185,0),r:7})
    needle(g,230,90)
    g.relics.push('double_stitch')
    for (let i=0; i<6; i++) g.cinch(path)
    expect(b.hp).toBeCloseTo(584-6*56*1.6)
    g.cinch(path)
    expect(b.hp).toBe(0)
    expect(g.boss).toBeUndefined()
    expect(g.result).toBe('victory')
    expect(g.fighting).toBe(false)
    expect(g.enemies.length+g.bullets.length+g.needles.length+g.echoes.length).toBe(0)
    expect(g.sounds.filter(s=>s.cue==='phase')).toHaveLength(1)
    expect(g.sounds.filter(s=>s.cue==='victory')).toHaveLength(1)
    expect(g.stamps.at(-1)).toMatchObject({motif:'peony',p:p(0,28),r:246})
    expect(g.stamps.filter(s=>s.motif==='peony')).toHaveLength(1)
    const final = JSON.stringify(g)
    for (let i=0; i<240; i++) g.step({move:p(1,0),weave:true,dash:true})
    expect(JSON.stringify(g)).toBe(final)
  })
})
