import { add, angle, clamp, cutLoop, distance, dot, length, mix, mul, sub, turn, unit, type Point } from '../core/geometry'

export const CAPACITY = 1200
export const DASH_CD = .85
export const STITCH = 16
export type StringLine = {
  a: Point, b: Point, life: number, charges: number, vibration: number, lastDash: number
}
export type Closure = { kind: 'cinch', path: Point[] } | { kind: 'string', a: Point, b: Point } | { kind: 'unwind' }

export class Thread {
  path: Point[]
  tip: Point
  used = 0
  private remainder = 0

  constructor(start: Point, readonly capacity = CAPACITY, readonly magnetic = false) {
    this.path = [start]
    this.tip = start
  }

  get span() { return distance(this.path[0], this.tip) }
  get ready() { return this.path.length >= 6 && this.used >= 115 && this.span <= (this.magnetic ? 90 : 56) }

  private close(): Closure {
    return { kind: 'cinch', path: [...this.path, this.tip] }
  }

  release(): Closure {
    if (this.ready) return this.close()
    return this.span >= 90
      ? { kind: 'string', a: this.path[0], b: this.tip }
      : { kind: 'unwind' }
  }

  // Carry fractional distance across frames and render the unsampled moving tip.
  extend(end: Point): Closure | undefined {
    let left = distance(this.tip, end)
    while (left > 1e-8) {
      const amount = Math.min(STITCH - this.remainder, left, this.capacity - this.used)
      this.tip = mix(this.tip, end, amount / left)
      left -= amount
      this.used += amount
      this.remainder += amount
      const loop = cutLoop(this.path, this.tip)
      if (loop) return { kind: 'cinch', path: loop }
      if (this.remainder >= STITCH - 1e-8) {
        this.path.push(this.tip)
        this.remainder = 0
      }
      if (this.ready && this.span <= (this.magnetic ? 58 : 36)) return this.close()
      if (this.used >= this.capacity - 1e-8) return this.span <= 95 ? this.close() : this.release()
    }
  }
}

export function wavePoint(line: StringLine, u: number) {
  const { a, b, vibration: t } = line
  const delta = unit(sub(b, a))
  const y = t < .55 ? 18 * Math.exp(-5.5 * t) * Math.sin(Math.PI * u) * Math.cos(38 * t) : 0
  return add(mix(a, b, u), mul({ x: -delta.y, y: delta.x }, y))
}

export function volleyAngle(line: StringLine, origin: Point, dash: Point, targets: Point[], assist = Math.PI/18) {
  const tangent = sub(line.b, line.a)
  let normal = { x: -tangent.y, y: tangent.x }
  if (dot(normal, dash) < 0) normal = mul(normal, -1)
  const facing = angle(normal)
  let nearest = Infinity, steer = 0
  for (const target of targets) {
    const to = sub(target, origin)
    if (dot(to, normal) <= 0 || length(to) >= nearest) continue
    nearest = length(to)
    steer = clamp(turn(angle(to) - facing), -assist, assist)
  }
  return facing + steer
}
