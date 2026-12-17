import { describe, it, expect } from 'vitest'
import { cutLoop, enclosed, intersection, measure, polar, zero } from '../src/core/geometry'
import { Thread } from '../src/game/thread'

const p = (x: number, y: number) => ({x, y})
const box = [zero, p(120,0), p(120,120), p(0,120)]

describe('stitch geometry', () => {
  it('calculates fractional crossings and closed endpoints', () => {
    expect(intersection(zero, p(3,3), p(0,3), p(3,0))).toEqual(p(1.5,1.5))
    expect(intersection(zero, p(3,3), p(3,3), p(3,0))).toEqual(p(3,3))
    expect(intersection(zero, p(3,3), p(1,1), p(4,4))).toBeUndefined()
    expect(intersection(zero, p(3,3), p(4,0), p(4,8))).toBeUndefined()
  })
  it('extracts a simple loop with no incoming tail or outgoing overshoot', () => {
    const path = [p(-99,0),...box]
    expect(cutLoop(path,p(40,-120))).toEqual([p(20,0), ...box.slice(1)])
    expect(cutLoop(box.slice(0,3),p(60,-10))).toBeUndefined()
  })
  it('uses signed moments for both windings and safe zero area', () => {
    for (const path of [box,[...box].reverse()])
      expect(measure(path)).toEqual({area:14400, center:p(60,60)})
    expect(measure([zero,zero])).toEqual({area:0,center:zero})
    expect(measure([zero,p(3,0),p(0,6)]).center).toEqual(p(1,2))
  })
  it('handles a concavity, exact corner and a half-radius grazing hit', () => {
    const path = [...box.slice(0,3), p(60,60), box[3]]
    expect(enclosed(p(60,95),path)).toBe(false)
    expect(enclosed(p(10,80),path)).toBe(true)
    expect(enclosed(p(-9,50),path,18)).toBe(true)
    expect(enclosed(p(-9.01,50),path,18)).toBe(false)
    expect(enclosed(p(-6,-8),path,20)).toBe(true)
    expect(enclosed(p(-7,-8),path,20)).toBe(false)
  })
})

describe('silk spool', () => {
  function trace() {
    const t = new Thread(zero)
    t.extend(p(11,0))
    for (const point of box.slice(1)) expect(t.extend(point)).toBeUndefined()
    return t
  }
  it('keeps the 16-unit stitch spacing through partial steps', () => {
    const t = trace()
    expect(t.path[1]).toEqual(p(16,0))
    expect(t.used).toBe(360)
    expect(t.path.length).toBe(23)
  })
  it('requires sufficient travel, marks 56, snaps at 36', () => {
    const t = new Thread(zero)
    t.extend(p(50,0)); t.extend(p(50,20)); t.extend(p(12,20))
    expect(t.ready).toBe(false)
    expect(t.release().kind).toBe('unwind')
    const a = trace()
    expect(a.extend(p(0,56))).toBeUndefined()
    expect(a.ready).toBe(true)
    expect(a.release().kind).toBe('cinch')
    expect(a.extend(p(0,36))?.kind).toBe('cinch')
  })
  it('pins a 90-unit span, unravels anything shorter', () => {
    const t = new Thread(zero)
    t.extend(p(89.99,0))
    expect(t.release().kind).toBe('unwind')
    t.extend(p(90,0))
    expect(t.release().kind).toBe('string')
  })
  it('automatically closes near the start at capacity, otherwise pins exactly at capacity', () => {
    const far = new Thread(zero)
    expect(far.extend(p(1234,0))).toEqual({kind:'string',a:zero,b:p(1200,0)})
    const near = new Thread(polar(0,202))
    let action
    for (let i=1; i<=360 && !action; i++) action = near.extend(polar(i*Math.PI/180,202))
    expect(near.used).toBeCloseTo(1200)
    expect(near.span).toBeGreaterThan(56)
    expect(action?.kind).toBe('cinch')
  })
})
