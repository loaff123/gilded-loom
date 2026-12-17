import { randomSeed, STEP as dt } from '../core/clock'
import { add, angle, clamp, distance, edgeDistance, enclosed, intersection, length, limit,
  measure, mul, polar, sub, turn, unit, zero, type Point } from '../core/geometry'
import { DASH_CD, Thread, volleyAngle, type Closure, type StringLine } from './thread'

export const RADIUS = 390
const PLAYER = 13
export type Controls = { move: Point, weave: boolean, dash: boolean }
export type Beetle = { p: Point, id: number, facing: number, hp: number, r: number, flash: number }
export type Shot = { p: Point, v: Point, r: number }
type Needle = Shot & { range: number, hits: Set<number> }
type Spark = { p: Point, dir: number, age: number, kind: 'silk' | 'hit' | 'hurt' | 'pluck' | 'rim' | 'grand' }
type Stamp = { p: Point, r: number, motif: 'lotus' | 'ginkgo' | 'chrysanthemum', rotation: number }
type Cinch = { path: Point[], center: Point, age: number, caught: number, converted: number, grand: boolean, damage: number }
export type Cue = 'pin' | 'snap' | 'cinch' | 'grand' | 'latch' | 'pluck' | 'dash' | 'hit' | 'defeat' | 'convert' | 'hurt'
export type Sound = { cue: Cue, value: number }
export const idle: Controls = { move: zero, weave: false, dash: false }

export const cinchDamage = (count: number, area: number) =>
  52 * (1 + clamp(count - 1, 0, 6) * .22) * (area <= 28000 ? 1.15 : 1)

export class Loom {
  p: Point = { x: 0, y: 116 }
  v: Point = zero
  facing = -Math.PI / 2
  hp = 5
  invulnerable = 0
  cooldown = 0
  dashTime = 0
  dashDirection = zero
  dashId = 0
  thread?: Thread
  strings: StringLine[] = []
  fading: StringLine[] = []
  enemies: Beetle[] = []
  bullets: Shot[] = []
  needles: Needle[] = []
  stamps: Stamp[] = []
  bursts: Spark[] = []
  washes: Cinch[] = []
  ghosts: { p: Point, angle: number, age: number }[] = []
  tracks: { p: Point, angle: number, age: number }[] = []
  sounds: Sound[] = []
  wave = 1
  time = 0
  score = 0
  resonance = 1
  freeze = 0
  hurt = 0
  plucks = 0
  loops = 0
  converted = 0
  result: 'clear' | 'defeat' | null = null
  reduced = false
  private held = false
  private comboTime = 0
  private serial = 0
  private barrage = 2.2
  private rest = 0
  private rng = randomSeed(1263)

  constructor(readonly practice = true) {
    if (practice) this.spawn()
  }

  beetle(p: Point) {
    const e = { p, r: 18, id: ++this.serial, facing: angle(sub(this.p, p)), hp: 52, flash: 0 }
    this.enemies.push(e)
    return e
  }

  private spawn() {
    const count = this.wave === 1 ? 3 : 6
    const away = angle(this.p) + Math.PI
    for (let i = 0; i < count; i++) {
      const a = away + (i - (count - 1) / 2) * (count === 3 ? .52 : .8)
      this.beetle(polar(a, count === 3 ? 222 : 347))
    }
  }

  private sound(cue: Cue, value = 0) { this.sounds.push({ cue, value }) }
  private spark(p: Point, kind: Spark['kind'], dir = 0) { this.bursts.push({ p, kind, dir, age: 0 }) }

  private combo(gain: number) {
    this.resonance = Math.min(8, this.resonance + gain)
    this.comboTime = 4.8
  }

  private damage(e: Beetle, amount: number) {
    e.hp -= amount
    e.flash = .1
    this.spark(e.p, 'hit', e.facing)
    if (e.hp <= 0) {
      this.score += Math.round(100 * this.resonance)
      this.sound('defeat', Math.floor(this.resonance))
    } else this.sound('hit')
  }

  cinch(path: Point[]) {
    const { area, center } = measure(path)
    if (area < 1800) {
      this.spark(this.p, 'rim')
      return
    }
    const caught = this.enemies.filter(e => enclosed(e.p, path, e.r))
    const damage = cinchDamage(caught.length, area)
    for (const e of caught) this.damage(e, damage)
    const finish = caught.some(e => e.hp <= 0)
    this.enemies = this.enemies.filter(e => e.hp > 0)
    let converted = 0
    this.bullets = this.bullets.filter(b => {
      if (!enclosed(b.p, path, b.r)) return true
      this.spark(b.p, 'silk', angle(sub(center, b.p)))
      converted++
      return false
    })
    if (converted) {
      this.cooldown = Math.max(0, this.cooldown - converted * .1 * DASH_CD)
      this.score += Math.round(15 * this.resonance * converted)
      this.converted += converted
      this.sound('convert', converted)
    }
    const grand = caught.length >= 3 || converted >= 5 || finish
    if (grand) {
      const motifs = ['lotus', 'ginkgo', 'chrysanthemum'] as const
      this.stamps.push({ p: center, r: clamp(Math.sqrt(area / Math.PI) * 1.12, 72, 190),
        rotation: this.rng() * .8 - .4, motif: motifs[this.stamps.length % 3] })
      this.spark(center, 'grand')
    }
    this.washes.push({ path, center, age: 0, caught: caught.length, converted, grand, damage })
    this.freeze = this.reduced ? 0 : grand ? .06 : .025
    this.sound(grand ? 'grand' : 'cinch', caught.length + converted)
    if (caught.length + converted) this.combo(grand ? 2 : 1)
    this.loops++
  }

  private retire(line: StringLine) {
    this.fading.push({ ...line, life: line.charges ? .32 : .55 })
  }

  resolve(action: Closure) {
    this.thread = undefined
    if (action.kind === 'cinch') this.cinch(action.path)
    else if (action.kind === 'string') {
      if (this.strings.length === 3) this.retire(this.strings.shift()!)
      this.strings.push({ a: action.a, b: action.b, life: 4.8, charges: 2, vibration: 1, lastDash: -1 })
      this.sound('latch')
    } else this.spark(this.p, 'rim')
  }

  private pluck(prev: Point) {
    for (const line of this.strings) {
      if (line.vibration < .12 || line.lastDash === this.dashId) continue
      const origin = intersection(prev, this.p, line.a, line.b)
      if (!origin) continue
      line.vibration = 0
      line.lastDash = this.dashId
      line.charges--
      const aim = volleyAngle(line, origin, this.dashDirection, this.enemies.map(e => e.p))
      for (let i = -2; i <= 2; i++) {
        this.needles.push({ p: origin, r: 3, v: polar(aim + i * 11 * Math.PI / 180, 790),
          range: 560, hits: new Set() })
      }
      this.cooldown = Math.max(0, this.cooldown - DASH_CD * .25)
      this.plucks++
      this.combo(1)
      this.sound('pluck', distance(line.a, line.b))
      this.spark(origin, 'pluck', aim)
      if (!line.charges) this.retire(line)
    }
    this.strings = this.strings.filter(s => s.charges)
  }

  private move(input: Controls) {
    const prev = this.p
    if (input.dash && !this.cooldown && !this.dashTime) {
      this.dashDirection = length(input.move) ? unit(input.move) : polar(this.facing)
      this.dashTime = .15
      this.dashId++
      this.invulnerable = Math.max(.21, this.invulnerable)
      this.cooldown = DASH_CD
      this.sound('dash')
    }
    const dashing = this.dashTime > 0
    if (dashing) {
      this.facing = angle(this.dashDirection)
      this.p = add(prev, mul(this.dashDirection, 160 * Math.min(this.dashTime, dt) / .15))
      this.dashTime = Math.max(0, this.dashTime - dt)
      if (this.dashTime < 1e-8) this.dashTime = 0
      if (!this.reduced && this.ghosts.length < 18)
        this.ghosts.push({ p: prev, age: 0, angle: this.facing })
      this.v = zero
    } else {
      const goal = mul(unit(input.move), 325)
      this.v = add(this.v, limit(sub(goal, this.v), (length(goal) ? 2600 : 1850) * dt))
      this.p = add(prev, mul(this.v, dt))
      if (length(this.v) > 1) this.facing += turn(angle(this.v) - this.facing) * .23
    }
    this.p = limit(this.p, RADIUS - PLAYER)
    if (dashing) this.pluck(prev)
    if (this.thread) {
      const ready = this.thread.ready
      const outcome = this.thread.extend(this.p)
      if (outcome) this.resolve(outcome)
      else if (!ready && this.thread.ready) this.sound('snap')
    }
  }

  private hit(from: Point) {
    if (this.invulnerable > 0) return
    this.hp--
    this.hurt = .36
    this.invulnerable = 1
    const push = unit(sub(this.p, from))
    this.v = mul(push, 310)
    this.spark(this.p, 'hurt', angle(push))
    this.sound('hurt')
    if (!this.hp) this.result = 'defeat'
  }

  private enemiesStep() {
    for (const e of this.enemies) {
      const to = sub(this.p, e.p)
      const flank = .32 * Math.sin(e.id * 4.2 + this.time * 1.9)
      let heading = polar(angle(to) + flank)
      for (const other of this.enemies) {
        if (e === other) continue
        const delta = sub(e.p, other.p)
        const repel = Math.max(0, 1 - length(delta) / 53)
        heading = add(heading, mul(unit(delta), 2.35 * repel))
      }
      e.facing = angle(heading)
      e.p = limit(add(e.p, mul(unit(heading), dt * 95)), RADIUS - e.r)
      e.flash = Math.max(0, e.flash - dt)
      if (Math.floor(this.time * 7) !== Math.floor((this.time - dt) * 7))
        this.tracks.push({ p: e.p, angle: e.facing, age: 0 })
      if (distance(e.p, this.p) < e.r + PLAYER) this.hit(e.p)
    }
    if (!this.practice) return
    if (this.enemies.length) {
      this.barrage -= dt
      if (this.barrage <= 0) {
        // A slow practice fan from the far rim, never from under the shuttle.
        const from = polar(angle(this.p) + Math.PI + (this.rng() - .5) * 1.4, RADIUS - 14)
        const aim = angle(sub(this.p, from))
        for (let i = -2; i <= 2; i++)
          this.bullets.push({ p: from, v: polar(aim + .18 * i, 110), r: 7 })
        this.barrage += 3.9
      }
    } else {
      this.rest += dt
      if (this.rest < 1.25) return
      this.rest = 0
      this.bullets = []
      if (this.wave === 2) this.result = 'clear'
      else {
        this.wave++
        this.spawn()
        this.barrage = 1.2
      }
    }
  }

  private projectiles() {
    this.needles = this.needles.filter(n => {
      const start = n.p, step = Math.min(n.range, 790 * dt)
      n.p = add(n.p, mul(n.v, step / 790))
      n.range -= step
      for (const e of this.enemies) {
        if (e.hp > 0 && !n.hits.has(e.id) && edgeDistance(e.p, start, n.p) <= e.r + n.r) {
          n.hits.add(e.id)
          this.damage(e, 26)
        }
      }
      if (length(n.p) >= RADIUS) {
        this.spark(n.p, 'rim')
        return false
      }
      return n.range > 0
    })
    this.enemies = this.enemies.filter(e => e.hp > 0)
    // The inter-wave flourish is safe. Only shots actually caught in a loop score.
    if (this.practice && !this.enemies.length) {
      for (const b of this.bullets) this.spark(b.p, 'rim')
      this.bullets = []
      return
    }
    this.bullets = this.bullets.filter(b => {
      b.p = add(b.p, mul(b.v, dt))
      if (length(b.p) >= RADIUS - b.r) {
        this.spark(b.p, 'rim')
        return false
      }
      if (distance(this.p, b.p) < b.r + PLAYER && !this.invulnerable) {
        this.hit(b.p)
        return false
      }
      return true
    })
  }

  step(input: Controls) {
    if (this.result) return
    if (this.freeze > 0 && !this.reduced) {
      this.freeze = Math.max(0, this.freeze - dt)
      return
    }
    this.time += dt
    this.hurt = Math.max(0, this.hurt - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    this.comboTime = Math.max(0, this.comboTime - dt)
    if (!this.comboTime) this.resonance = Math.max(1, this.resonance - dt * .85)
    this.washes = this.washes.filter(f => (f.age += dt) < 1.15)
    this.bursts = this.bursts.filter(f => (f.age += dt) < .56)
    this.ghosts = this.ghosts.filter(f => (f.age += dt) < .28)
    this.tracks = this.tracks.filter(f => (f.age += dt) < .62)
    for (const list of [this.strings, this.fading]) {
      for (const line of list) {
        line.life -= dt
        line.vibration += dt
      }
    }
    this.fading = this.fading.filter(s => s.life > 0)
    this.strings = this.strings.filter(s => s.life > 1e-8)
    if (input.weave && !this.held) {
      this.thread = new Thread(this.p)
      this.sound('pin')
    }
    if (!input.weave && this.thread) this.resolve(this.thread.release())
    this.held = input.weave
    this.move(input)
    this.projectiles()
    this.enemiesStep()
  }
}
