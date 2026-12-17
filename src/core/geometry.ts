export type Point = { x: number, y: number }
export const zero = { x: 0, y: 0 }
export const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y })
export const mul = (a: Point, k: number) => ({ x: a.x * k, y: a.y * k })
export const polar = (a: number, r = 1) => ({ x: Math.cos(a) * r, y: Math.sin(a) * r })
export const angle = (p: Point) => Math.atan2(p.y, p.x)
export const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
export const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x
export const length = (p: Point) => Math.hypot(p.x, p.y)
export const distance = (a: Point, b: Point) => length(sub(a, b))
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const mix = (a: Point, b: Point, u: number) => add(a, mul(sub(b, a), u))
export const unit = (v: Point) => mul(v, 1 / (length(v) || 1))
export const limit = (v: Point, max: number) => length(v) > max ? mul(unit(v), max) : v
export const turn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta))

/** Closed endpoints count. Parallel or retraced thread has no unique crossing. */
export function intersection(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const r = sub(b, a), s = sub(d, c), denom = cross(r, s)
  if (Math.abs(denom) < 1e-9) return
  const t = cross(sub(c, a), s) / denom
  const u = cross(sub(c, a), r) / denom
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return mix(a, b, t)
}

/** Test a prospective last stitch. Discard the loose lead-in before the crossing. */
export function cutLoop(path: Point[], end: Point): Point[] | undefined {
  const n = path.length
  for (let i = 0; i <= n - 4; i++) {
    const hit = intersection(path[n - 1], end, path[i], path[i + 1])
    if (hit) return [hit, ...path.slice(i + 1)]
  }
}

export function measure(path: Point[]) {
  let twice = 0, x = 0, y = 0
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length]
    const w = cross(a, b)
    twice += w
    x += (a.x + b.x) * w
    y += (a.y + b.y) * w
  }
  return {
    area: Math.abs(twice) / 2,
    center: twice ? { x: x / (3 * twice), y: y / (3 * twice) } : path[0] ?? zero,
  }
}

export function edgeDistance(p: Point, a: Point, b: Point) {
  const ab = sub(b, a)
  return distance(p, mix(a, b, clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1), 0, 1)))
}

export function enclosed(p: Point, path: Point[], radius = 0) {
  let inside = false
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length]
    if (edgeDistance(p, a, b) <= radius * .5) return true
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y))
      inside = !inside
  }
  return inside
}
