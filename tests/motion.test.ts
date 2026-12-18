import { describe, expect, it } from 'vitest'
import { length, zero } from '../src/core/geometry'
import { idle, Loom } from '../src/game/loom'
import { recoil } from '../src/render/action'

const loop = [{x:-90,y:-90},{x:90,y:-90},{x:90,y:90},{x:-90,y:90}]

describe('Motion',()=>{
  it('leaves the upper arc clear after 192 ticks even in reduced motion',()=>{
    for (const reduced of [true,false]) {
      const g = new Loom()
      g.reduced = reduced
      for (let i=0;i<191;i++) g.step(idle)
      expect(g.banner).toBeGreaterThan(0)
      g.step(idle)
      expect(g.banner).toBe(0)
    }
  })

  it('kicks along the impact normal and stops as soon as preferences change',()=>{
    const g = new Loom(false)
    g.hit({x:-150,y:g.p.y})
    for (let i=0;i<4;i++) g.step(idle)
    expect(recoil(g).x).toBeGreaterThan(0)
    expect(recoil(g).y).toBeCloseTo(0)
    expect(length(recoil(g))).toBeLessThan(4)
    g.beetle(zero)
    g.cinch(loop)
    expect(g.freeze).toBeGreaterThan(0)
    g.reduced = true
    expect(recoil(g)).toEqual(zero)
    expect(g.freeze).toBe(0)
    g.step({...idle,dash:true})
    expect(g.dashTime).toBeGreaterThan(0)
    expect(g.ghosts).toHaveLength(0)
    g.cinch(loop)
    expect(g.washes.at(-1)?.highlight).toBe(false)
    expect(g.freeze).toBe(0)
  })

  it('counts simultaneous hits as one pulse and allows at most three onsets in any second',()=>{
    const g = new Loom(false)
    const pulses: number[] = []
    for (let i=0;i<360;i++) {
      // Overdrive the visual effect with an echo per tick, without hit-stop.
      g.cinch(loop,1)
      if (g.washes.at(-1)?.highlight) pulses.push(g.time)
      g.step(idle)
    }
    expect(pulses.length).toBeGreaterThan(6)
    for (let i=3;i<pulses.length;i++) expect(pulses[i]-pulses[i-3]).toBeGreaterThan(1)
    const h = new Loom(false)
    const group = [h.spawnEnemy('warden',zero),h.spawnEnemy('warden',zero)]
    h.cinch(loop)
    expect(group.every(e=>e.flash>0)).toBe(true)
    expect(h.washes[0].highlight).toBe(true)
  })
})
