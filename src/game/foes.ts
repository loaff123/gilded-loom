import { STEP as dt } from '../core/clock'
import { add, angle, clamp, distance, dot, length, limit, mix, mul, polar, sub, turn, unit, type Point } from '../core/geometry'
import { PLAYER, RADIUS, type Loom } from './loom'
import { STITCH, type Thread } from './thread'

const stats = {
  beetle: { hp: 52, speed: 95, r: 18 },
  moth: { hp: 76, speed: 125, r: 20 },
  spool: { hp: 96, speed: 68, r: 22 },
  warden: { hp: 145, speed: 62, r: 26 },
}
export type EnemyKind = keyof typeof stats
export type Enemy = {
  kind: EnemyKind, p: Point, id: number, hp: number, maxHp: number, r: number, facing: number,
  flash: number, cracked: number, slow: number, shock: number, cooldown: number,
  state: 'moving' | 'lock' | 'lunge' | 'stun' | 'slam',
  timer: number, target: Point, travel: number, cut: boolean
}

export const SHEARS_R = 68, CORE_R = 35, BLADE_R = 40
export type Boss = {
  p: Point, hp: number, maxHp: number, phase: 1 | 2, blades: [Point,Point], sentinels: Point[],
  state: 'aim' | 'corridor' | 'charge' | 'recover' | 'orbit' | 'summon' | 'dance',
  facing: number, timer: number, stagger: number, flash: number, transition: number,
  spin: number, fire: number, slow: number
}

const TAU = 2 * Math.PI
const beat = 60 / 112
const tick = (n: number) => n > dt + 1e-9 ? n - dt : 0

export function enemy(kind: EnemyKind, p: Point, id: number): Enemy {
  const { hp, r } = stats[kind]
  return { kind, p, id, hp, maxHp: hp, r, facing: angle(p) + Math.PI,
    flash: 0, cracked: 0, slow: 0, shock: 0, cooldown: kind === 'spool' ? (2 + id % 3) * beat : 0,
    state: 'moving', timer: 0, target: p, travel: 0, cut: false }
}

export function boss(hp: number): Boss {
  const p = { x: 0, y: -156 }
  return { p, hp, maxHp: hp, phase: 1, blades: [p,p], sentinels: [], state: 'aim',
    facing: Math.PI / 2, timer: .9, stagger: 0, flash: 0, transition: 0, spin: 0, fire: 0, slow: 0 }
}

// Use the actual stitch, not the midpoint between the start pin and shuttle.
function midpoint(thread: Thread) {
  const u = thread.used / (2 * STITCH)
  const i = Math.floor(u)
  return mix(thread.path[i], thread.path[i+1] ?? thread.tip, u-i)
}

function moving(g: Loom, e: Enemy, heading: Point) {
  for (const other of g.enemies) {
    if (other === e) continue
    const delta = sub(e.p, other.p)
    const repel = Math.max(0, 1 - length(delta) / 53)
    heading = add(heading, mul(unit(delta), 2.35 * repel))
  }
  e.facing = angle(heading)
  const speed = stats[e.kind].speed * (e.slow > 0 ? .65 : 1)
  e.p = limit(add(e.p, mul(unit(heading), dt * speed)), RADIUS - e.r)
}

// Radial correction plus a persistent tangent gives each flier an orbit with a stable radius.
function orbit(e: Enemy, center: Point, radius: number) {
  const delta = sub(e.p, center)
  const radial = polar(angle(delta)), sign = e.id % 2 ? -1 : 1
  const tangent = { x: -radial.y * sign, y: radial.x * sign }
  const steering = add(tangent, mul(radial, clamp((radius - length(delta)) / 54,-2,2)))
  return sub(steering,mul(unit(e.p),Math.max(0,length(e.p)-310) / 21))
}

function moth(g: Loom, e: Enemy) {
  switch (e.state) {
    case 'lock':
      if (!e.timer) {
        e.state = 'lunge'
        e.cut = false
        e.travel = distance(e.p,e.target) + 70
      }
      return
    case 'lunge': {
      const prev = e.p
      const travel = Math.min(e.travel,440 * dt * (e.slow > 0 ? .65 : 1))
      e.travel -= travel
      const next = add(prev,polar(e.facing,travel))
      e.p = limit(next,RADIUS-e.r)
      if (!e.cut) e.cut = g.snip(prev,e.p)
      if (e.travel < 1e-7 || length(next) >= RADIUS - e.r) {
        e.state = e.cut ? 'moving' : 'stun'
        e.timer = e.cut ? 0 : .65
        e.cooldown = e.timer + .95
      }
      return
    }
    case 'stun':
      if (!e.timer) e.state = 'moving'
      return
  }
  if (!e.cooldown && g.thread && g.thread.used > 140) {
    e.state = 'lock'
    e.timer = .55
    e.target = midpoint(g.thread)
    e.facing = angle(sub(e.target,e.p))
    g.sound('lock')
  } else moving(g,e,orbit(e,g.p,196))
}

function spool(g: Loom, e: Enemy) {
  moving(g,e,orbit(e,{ x:0, y:0 },266+24*Math.sin(e.id+g.time*.48)))
  if (e.cooldown) return
  const to = sub(g.p,e.p)
  // Lead the arc back towards the current shuttle location at the expected flight time.
  const curve = e.id % 2 ? -.24 : .24
  const aim = angle(to) - curve * length(to) / (2 * 185)
  for (let i = 0; i < 4; i++) {
    g.bullets.push({ p:e.p, v:polar(aim+(i-1.5)*.18,185), r:7, curve })
  }
  g.sound('volley')
  e.cooldown = 4 * beat
}

function warden(g: Loom, e: Enemy) {
  const d = distance(e.p,g.p)
  if (e.state === 'slam') {
    if (e.timer) return
    e.state = 'moving'
    e.shock = .32
    e.cooldown = 2.8
    g.sound('slam')
    if (d <= 95) g.hit(e.p)
  } else if (!e.cooldown && d <= 95) {
    e.state = 'slam'
    e.timer = .52
  } else if (!e.shock) moving(g,e,unit(sub(g.p,e.p)))
}

// Positive ray/circle intersection. Telegraph, travel and blade separation share these limits.
export function reach(p: Point, facing: number) {
  const along = dot(p,polar(facing))
  return Math.max(0,Math.sqrt(Math.max(0,along*along + (RADIUS-88)**2 - dot(p,p))) - along)
}

function twins(b: Boss, t: number) {
  const open = 1 - (b.transition / .85)**2
  for (const i of [0,1]) {
    const a = b.spin + i * Math.PI
    const extension = 48 + open * (92+22*Math.sin(2.5*t+i*Math.PI)+12*Math.sin(3.6*t))
    b.blades[i] = add(b.p,polar(a,Math.min(reach(b.p,a),extension)))
  }
}

export function split(g: Loom, b: Boss) {
  b.state = 'dance'
  b.phase = 2
  b.transition = .85
  b.sentinels = []
  b.timer = 0
  b.stagger = 0
  b.spin = angle(b.p)+Math.PI/2
  b.fire = 1.9
  // Leave room for both blades, even if the opening hit arrived against the rim.
  b.p = limit(b.p,258)
  twins(b,g.time)
}

function pinwheel(g: Loom, from: Point, a: number, count: number) {
  for (let i = 0; i < count; i++)
    g.bullets.push({ p:from, v:polar(a+i*TAU/count,115), r:7, curve:.18 })
}

function dance(g: Loom, b: Boss, movement: number) {
  const target = limit(add(mul(g.p,.45),polar(g.time*.85,84)),125)
  b.p = add(b.p,limit(sub(target,b.p),movement*(b.transition ? 185 : 68)))
  b.spin += movement*(1.13+.53*Math.sin(g.time*2.36))
  twins(b,g.time)
  if (b.transition) return
  if (!b.fire) {
    pinwheel(g,b.p,b.spin,6)
    g.sound('volley')
    b.fire = 5 * beat
  }
  for (const blade of b.blades) if (distance(g.p,blade) < BLADE_R + PLAYER) g.hit(blade)
  if (distance(g.p,b.p) < CORE_R + PLAYER) g.hit(b.p)
}

function sentinels(g: Loom, b: Boss) {
  b.spin += dt*.83
  const r = Math.min(154, RADIUS-length(b.p)-33)
  b.sentinels = [0,1,2].map(i=>add(b.p,polar(b.spin+i*TAU/3,r)))
  if (b.fire || b.state === 'corridor') return
  b.sentinels.forEach((point,i)=>pinwheel(g,point,b.spin+i*TAU/3,3))
  g.sound('volley')
  b.fire = 6 * beat
}

function shears(g: Loom, b: Boss) {
  // Barbs slow motion while the telegraph and stun clocks keep real time.
  const movement = b.slow ? dt*.65 : dt
  b.slow = tick(b.slow)
  b.flash = tick(b.flash)
  b.stagger = tick(b.stagger)
  if (b.transition) {
    b.transition = tick(b.transition)
    // Finish unhinging even if a second needle immediately staggers the core.
    if (b.stagger) twins(b,g.time)
  }
  if (b.stagger) return
  b.timer = tick(b.timer)
  b.fire = tick(b.fire)
  if (b.phase === 2) return dance(g,b,movement)
  if (b.state !== 'corridor' && b.state !== 'charge') {
    b.facing += turn(angle(sub(g.p,b.p))-b.facing)*.05
  }
  switch (b.state) {
    case 'aim':
      if (!b.timer) {
        b.facing = angle(sub(g.p,b.p))
        b.state = 'corridor'
        b.timer = .75
        g.sound('lock')
      }
      break
    case 'corridor':
      if (!b.timer) {
        b.state = 'charge'
        b.sentinels = []
        g.sound('scissors')
      }
      break
    case 'charge': {
      const prev = b.p, remaining = reach(prev,b.facing)
      b.p = add(prev,polar(b.facing,Math.min(remaining,movement*660)))
      g.snip(prev,b.p)
      if (remaining <= movement*660) {
        b.state = 'recover'
        b.timer = 1.1
      }
      break
    }
    case 'recover':
      if (!b.timer) {
        b.state = 'orbit'
        b.timer = 9 * beat
        b.fire = 3 * beat
      }
      break
    case 'orbit':
      b.p = add(b.p,limit(sub(polar(g.time*.55,122),b.p),155*movement))
      if (!b.timer) {
        b.state = 'summon'
        b.timer = 2 * beat
        const away = angle(g.p)+Math.PI
        for (let i = g.enemies.length; i < 2; i++)
          g.spawnEnemy('moth',polar(away+(i ? .8 : -.8),284))
      }
      break
    case 'summon':
      if (!b.timer) {
        b.state = 'aim'
        b.timer = .85
      }
  }
  if (b.sentinels.length || (b.state === 'orbit' && length(b.p) < 210)) sentinels(g,b)
  if (distance(g.p,b.p) < SHEARS_R + PLAYER) g.hit(b.p)
}

export function stepFoes(g: Loom) {
  for (const e of g.enemies) {
    e.flash = tick(e.flash)
    e.cracked = tick(e.cracked)
    e.timer = tick(e.timer)
    e.shock = tick(e.shock)
    e.cooldown = tick(e.cooldown)
    switch (e.kind) {
      case 'beetle': {
        const flank = .32*Math.sin(e.id*4.2+g.time*1.9)
        moving(g,e,polar(angle(sub(g.p,e.p))+flank))
        if (Math.floor(g.time * 7) !== Math.floor((g.time-dt)*7))
          g.tracks.push({ p:e.p, angle:e.facing, age:0 })
        break
      }
      case 'moth': moth(g,e); break
      case 'spool': spool(g,e); break
      case 'warden': warden(g,e); break
    }
    e.slow = tick(e.slow)
    if (distance(e.p,g.p) < e.r + PLAYER) g.hit(e.p)
  }
  if (g.boss) shears(g,g.boss)
}
