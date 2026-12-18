import { randomSeed, STEP as dt } from '../core/clock'
import { add, angle, clamp, distance, edgeDistance, enclosed, intersection, length, limit,
  measure, mix, mul, polar, sub, turn, unit, zero, type Point } from '../core/geometry'
import { CAPACITY, DASH_CD, Thread, volleyAngle, type Closure, type StringLine } from './thread'
import { BLADE_R, CORE_R, SHEARS_R, boss, enemy, split, stepFoes, type Boss, type Enemy, type EnemyKind } from './foes'
import { offers, sovereignBonus, withinReach, type Relic } from './relics'
import { ACT_V_HP, isBossWave, populate } from './waves'

export const RADIUS = 390
export const RIBBON_SECONDS = 1.6
export const PLAYER = 13
export type Controls = { move: Point, weave: boolean, dash: boolean, aim?: Point }
export type Shot = { p: Point, v: Point, r: number, curve?: number }
const PLUCK_DAMAGE = 22
type Needle = Shot & {
  range: number, hits: Set<number>, damage?: number, seeking?: boolean, nova?: boolean,
  volleyId?: number, bladeDamage?: number
}
type Spark = { p: Point, dir: number, age: number, kind: 'silk' | 'hit' | 'hurt' | 'pluck' | 'rim' | 'grand' | 'phase' | 'critical' | 'shatter' | 'brass' | 'ward' }
type Stamp = { p: Point, r: number, motif: 'lotus' | 'ginkgo' | 'chrysanthemum' | 'peony', rotation: number }
type Cinch = { path: Point[], center: Point, age: number, caught: number, converted: number, grand: boolean, damage: number, highlight: boolean }
export type Cue = 'pin' | 'snap' | 'cinch' | 'grand' | 'latch' | 'pluck' | 'dash' | 'hit' | 'defeat' | 'convert' | 'hurt'
  | 'lock' | 'snip' | 'clink' | 'shatter' | 'slam' | 'volley' | 'phase' | 'scissors' | 'draft' | 'pick' | 'clear' | 'victory'
export type Sound = { cue: Cue, value: number }
export type Mode = 'campaign' | 'endless'
export const idle: Controls = { move: zero, weave: false, dash: false }

export const cinchDamage = (count: number, area: number) =>
  56 * (1 + clamp(count - 1, 0, 6) * .25) * (area <= 28000 ? 1.15 : 1)

export class Loom {
  p: Point = { x: 0, y: 116 }
  v: Point = zero
  facing = -Math.PI / 2
  hp = 5
  wards = 0
  invulnerable = 0
  cooldown = 0
  dashTime = 0
  dashDirection = zero
  dashId = 0
  thread?: Thread
  jam = 0
  cuts: { halves: Point[][], p: Point, age: number }[] = []
  echoes: { path: Point[], delay: number, damage: number }[] = []
  strings: StringLine[] = []
  fading: StringLine[] = []
  enemies: Enemy[] = []
  boss?: Boss
  bullets: Shot[] = []
  needles: Needle[] = []
  stamps: Stamp[] = []
  bursts: Spark[] = []
  washes: Cinch[] = []
  ghosts: { p: Point, angle: number, age: number }[] = []
  tracks: { p: Point, angle: number, age: number }[] = []
  sounds: Sound[] = []
  relics: Relic[] = []
  draft: Relic[] = []
  act = 1
  wave = 1
  banner = 0
  time = 0
  score = 0
  resonance = 1
  freeze = 0
  hurt = 0
  plucks = 0
  loops = 0
  kills = 0
  converted = 0
  result: 'victory' | 'defeat' | null = null
  private still = false
  private lastPulse = -1
  private held = false
  private comboTime = 0
  private serial = 0
  private refundedDash = -1
  private volleyHits = new Map<number, Set<number>>()
  private barrage = 2.2
  private rest = 0
  private rng: () => number

  constructor(readonly practice = true, readonly mode: Mode = 'campaign', seed = 1263) {
    this.rng = randomSeed(seed)
    if (practice) this.beginWave()
  }

  get reduced() { return this.still }
  set reduced(value: boolean) {
    if (value && !this.still) {
      this.freeze = 0
      this.ghosts = []
      for (const e of this.enemies) e.flash = 0
      if (this.boss) this.boss.flash = 0
    }
    this.still = value
  }

  has(id: Relic) { return this.relics.includes(id) }
  get capacity() { return this.has('sovereign_thread') ? 1740 : CAPACITY }
  get dashDelay() { return this.has('quicksilver_bobbin') ? .55 : DASH_CD }
  get fighting() { return !this.result && !this.draft.length && !!(this.boss || this.enemies.length) }
  get tension() { return this.mode==='endless' ? this.wave>=5 : this.act>=5 || (this.act===4 && this.wave===2) }

  sound(cue: Cue, value = 0) { this.sounds.push({ cue, value }) }
  private spark(p: Point, kind: Spark['kind'], dir = 0) { this.bursts.push({ p, kind, dir, age: 0 }) }

  // Hits in one simulation tick form a single accent. Even overlapping
  // volleys, brocade and echoes cannot start a fourth bright pulse in 1 s.
  private highlight() {
    if (this.reduced) return false
    if (this.time - this.lastPulse >= .35) this.lastPulse = this.time
    return this.time === this.lastPulse
  }

  spawnEnemy(kind: EnemyKind, p: Point) {
    const e = enemy(kind,p,++this.serial)
    e.facing = angle(sub(this.p,p))
    this.enemies.push(e)
    return e
  }

  beetle(p: Point) { return this.spawnEnemy('beetle',p) }

  beginWave() {
    this.rest = 0
    this.banner = this.wave===1 || this.mode==='endless' ? RIBBON_SECONDS : 0
    this.barrage = this.wave===1 ? 2.2 : 1.2
    if (isBossWave(this)) {
      // A fifth Endless wave can follow live movement without an intervening draft.
      this.thread = undefined
      this.held = false
      this.dashTime = 0
      this.ghosts = []
      this.p = { x:0, y:208 }
      this.v = zero
      // Keep mini-boss health proportional to the original 950 HP campaign curve.
      this.boss = boss(this.mode==='campaign' ? ACT_V_HP : Math.round((325+15*this.wave)*ACT_V_HP/950))
    } else populate(this)
  }

  pick(index: number) {
    const card = this.draft[index]
    if (!card) return
    if (this.has(card)) {
      this.mend()
      this.score += 500
    } else this.relics.push(card)
    this.draft = []
    if (this.mode==='campaign') {
      this.act++
      this.wave = 1
      this.hp = Math.min(5,this.hp+2)
    } else this.wave++
    this.p = { x:0, y:116 }
    this.facing = -Math.PI/2
    this.v = zero
    this.cooldown = this.dashTime = this.jam = 0
    this.held = false
    this.sound('pick')
    this.beginWave()
  }

  private progress() {
    if (!this.practice || this.result) return
    if (this.fighting) {
      if (this.act!==1 || this.mode==='endless') return
      this.barrage -= dt
      if (this.barrage <= 0) {
        const from = polar(angle(this.p) + Math.PI + (this.rng() - .5) * 1.4, RADIUS - 14)
        const aim = angle(sub(this.p, from))
        for (let i = -2; i <= 2; i++) this.bullets.push({ p: from, v: polar(aim + .18 * i, 110), r: 7 })
        this.barrage += 3.9
      }
      return
    }
    this.rest += dt
    if (this.rest < 1.25) return
    this.needles = []
    this.volleyHits.clear()
    this.echoes = []
    if (this.wave%2) {
      this.wave++
      this.beginWave()
    } else {
      this.thread = undefined
      this.strings = []
      this.fading = []
      this.draft = offers(this.relics,this.rng)
      this.sound('clear')
      this.sound('draft')
    }
  }

  private combo(gain: number) {
    this.resonance = Math.min(8, this.resonance + gain)
    this.comboTime = 4.8
  }

  private mend() {
    if (this.hp<5) this.hp++
    else this.wards = Math.min(2,this.wards+1)
    this.spark(this.p,'ward')
  }

  hit(from: Point) {
    if (this.invulnerable > 0 || this.result) return
    if (this.wards) {
      this.wards--
      this.spark(this.p,'ward')
      this.sound('clink')
    } else {
      this.hp--
      this.hurt = .36
      this.sound('hurt')
      this.spark(this.p,'hurt',angle(sub(this.p,from)))
      if (!this.hp) this.result = 'defeat'
    }
    this.invulnerable = 1
    this.v = mul(unit(sub(this.p,from)),310)
  }

  snip(from: Point, to: Point) {
    if (!this.thread) return false
    const path = [...this.thread.path,this.thread.tip]
    for (let i=1; i<path.length; i++) {
      const a = path[i-1], b = path[i]
      // A lunge straight along a stitch can overlap it without a unique intersection.
      const p = intersection(from,to,a,b) ?? (edgeDistance(to,a,b)<1e-6 ? to
        : edgeDistance(a,from,to)<1e-6 ? a : undefined)
      if (!p) continue
      this.cuts.push({halves:[path.slice(0,i).reverse(),path.slice(i)],p,age:0})
      this.thread = undefined
      this.jam = .45
      this.held = false
      this.sound('snip')
      return true
    }
    return false
  }

  private damage(e: Enemy, amount: number, source: 'cinch' | 'needle' | 'silk') {
    if (e.hp<=0) return
    const barbs = source==='silk'
    let brass = false
    if (e.kind==='warden') {
      if (source==='cinch') {
        if (!e.cracked) {
          this.spark(e.p,'shatter')
          this.sound('shatter')
        }
        e.cracked = 4
      }
      if (e.cracked) amount *= 1.5
      else if (source==='needle') {
        amount *= .25
        brass = true
        this.sound('clink')
      }
    }
    e.hp -= amount
    if (!barbs || e.hp<=0) {
      if (this.highlight()) e.flash = .1
      this.spark(e.p,brass?'brass':'hit',e.facing)
    }
    if (e.hp <= 0) {
      this.kills++
      this.score += Math.round(100*this.resonance)
      this.sound('defeat',Math.floor(this.resonance))
      if (source==='cinch' && this.has('brocade_nova')) {
        for (let i=0; i<6; i++) this.fire(e.p,i*Math.PI/3,22)
      }
    } else if (!barbs && !brass) this.sound('hit')
  }

  private damageBoss(b: Boss, damage: number, critical: boolean | 'upgrade', quiet = false) {
    if (b.hp<=0) return
    b.hp = Math.max(0,b.hp - damage*(critical==='upgrade' ? .6 : critical ? 1.6 : 1))
    if (!quiet) {
      if (this.highlight()) b.flash = .1
      if (critical) {
        if (!b.stagger) {
          this.spark(b.p,'critical')
          this.sound('shatter')
        }
        b.stagger = .48
      } else this.sound('hit')
    }
    if (b.hp>0 && b.phase===1 && b.hp<=b.maxHp/2) {
      split(this,b)
      this.sound('phase')
      this.spark(b.p,'phase')
    }
  }

  private finishBoss() {
    if (!this.boss || this.boss.hp>0) return
    this.kills++
    this.score += Math.round(1250*this.resonance)
    this.boss = undefined
    this.enemies = []
    this.bullets = []
    this.needles = []
    this.volleyHits.clear()
    this.echoes = []
    this.thread = undefined
    if (this.mode==='campaign') {
      this.stamps.push({p:{x:0,y:28},r:246,rotation:0,motif:'peony'})
      this.result = 'victory'
      this.sound('victory')
    } else {
      this.stamps.push({p:zero,r:160,rotation:0,motif:'peony'})
      this.spark(zero,'phase')
      this.sound('clear')
    }
  }

  cinch(path: Point[], echoDamage?: number) {
    const { area, center } = measure(path)
    if (area < 1800) {
      this.spark(this.p,'rim')
      return
    }
    const caught = this.enemies.filter(e => enclosed(e.p,path,e.r))
    const b = this.boss
    const core = b && enclosed(b.p,path,b.phase===1?SHEARS_R:CORE_R)
    const blade = b?.phase===2 && b.blades.some(p=>enclosed(p,path,BLADE_R))
    const count = caught.length + Number(!!(core || blade))
    const bonus = this.has('sovereign_thread') ? sovereignBonus(area,this.resonance) : 0
    const damage = echoDamage ?? cinchDamage(count,area)*(1+bonus)
    for (const e of caught) this.damage(e,damage,'cinch')
    if (b && (core || blade)) this.damageBoss(b,damage,!!core && blade)
    const finish = caught.some(e => e.hp<=0) || b?.hp===0
    this.enemies = this.enemies.filter(e => e.hp>0)
    let converted = 0
    this.bullets = this.bullets.filter(shot => {
      const reach = shot.r + (this.has('silk_magnet') ? 90 : 0) // enclosed uses half the radius
      if (!enclosed(shot.p,path,reach)) return true
      this.spark(shot.p,'silk',angle(sub(center,shot.p)))
      converted++
      return false
    })
    if (converted) {
      this.cooldown = Math.max(0,this.cooldown - converted*.1*this.dashDelay)
      this.score += Math.round(15*this.resonance*converted)
      this.converted += converted
      this.sound('convert',converted)
    }
    const brocade = count>=3 || converted>=5
    const grand = brocade || finish
    if (brocade && this.has('crimson_velvet')) this.mend()
    if (grand) {
      const motifs = ['lotus','ginkgo','chrysanthemum'] as const
      this.stamps.push({p:center,r:clamp(Math.sqrt(area/Math.PI)*1.12,72,190),
        rotation:this.rng()*.8-.4,motif:motifs[this.stamps.length%3]})
      this.spark(center,'grand')
    }
    // A returning stitch replaces its old callout, even under reduced motion.
    if (echoDamage!==undefined && (count || converted)) this.washes = this.washes.filter(f=>f.path!==path)
    const multiplier = count!==1 ? 1 : core && blade ? 1.6 : caught[0]?.kind==='warden' ? 1.5 : 1
    this.washes.push({path,center,age:0,caught:count,converted,grand,damage:damage*multiplier,highlight:this.highlight()})
    this.freeze = this.reduced || echoDamage ? 0 : grand ? .06 : .025
    this.sound(grand?'grand':'cinch',count+converted)
    if (count+converted) this.combo(grand?2:1)
    if (echoDamage===undefined) {
      this.loops++
      if (this.has('double_stitch')) this.echoes.push({path,delay:.45,damage:damage*.55})
    }
    this.finishBoss()
  }

  private fire(p: Point, direction: number, damage: number, volleyId?: number) {
    const nova = volleyId===undefined
    this.needles.push({p,r:3,v:polar(direction,790),damage,nova,volleyId,range:560,hits:new Set(),
      seeking:!nova && this.has('koto_harmonics')})
  }

  private retire(line: StringLine) {
    this.fading.push({ ...line, life: line.charges ? .32 : .55 })
  }

  private pin(a: Point,b: Point) {
    const koto = this.has('koto_harmonics')
    if (this.strings.length===3) this.retire(this.strings.shift()!)
    this.strings.push({a,b,life:koto?7.2:4.8,charges:koto?3:2,vibration:1,lastDash:-1})
    this.sound('latch')
  }

  resolve(action: Closure) {
    this.thread = undefined
    if (action.kind==='cinch') this.cinch(action.path)
    else if (action.kind==='string') this.pin(action.a,action.b)
    else this.spark(this.p,'rim')
  }

  private pluck(prev: Point) {
    const targets = this.enemies.map(e=>e.p)
    if (this.boss) targets.push(this.boss.p)
    const koto = this.has('koto_harmonics')
    const trigger = (line: StringLine, origin: Point, chained = false) => {
      if (line.charges===0 || line.vibration<.12 || line.lastDash===this.dashId) return
      line.vibration = 0
      line.lastDash = this.dashId
      line.charges--
      const aim = volleyAngle(line,origin,this.dashDirection,targets,koto?Math.PI/9:Math.PI/18)
      const count = chained ? (koto?5:3) : (koto?8:5)
      const damage = PLUCK_DAMAGE * (chained ? .7 : 1)
      const volleyId = ++this.plucks
      for (let i=0; i<count; i++) this.fire(origin,aim+(i/(count-1)-.5)*44*Math.PI/180,damage,volleyId)
      if (this.refundedDash!==this.dashId) {
        this.refundedDash = this.dashId
        this.cooldown = Math.max(0,this.cooldown-this.dashDelay*.25)
      }
      this.combo(1)
      this.sound('pluck',distance(line.a,line.b))
      this.spark(origin,'pluck',aim)
      if (!line.charges) this.retire(line)
      if (this.has('resonant_loom')) {
        for (const other of this.strings)
          if (other.lastDash!==this.dashId && withinReach(line,other)) trigger(other,mix(other.a,other.b,.5),true)
      }
    }
    for (const line of this.strings) {
      const origin = intersection(prev,this.p,line.a,line.b)
      if (origin) trigger(line,origin)
    }
    this.strings = this.strings.filter(s=>s.charges)
  }

  private move(input: Controls) {
    const prev = this.p
    if (input.dash && !this.cooldown && !this.dashTime) {
      const toCursor = input.aim && sub(input.aim,this.p)
      this.dashDirection = length(input.move) ? unit(input.move)
        : length(this.v)>1 ? unit(this.v)
        : toCursor && length(toCursor)>1 ? unit(toCursor) : polar(this.facing)
      this.dashTime = .15
      this.dashId++
      this.invulnerable = Math.max(.21,this.invulnerable)
      this.cooldown = this.dashDelay
      this.sound('dash')
    }
    const dashing = this.dashTime>0
    if (dashing) {
      this.facing = angle(this.dashDirection)
      this.p = add(prev,mul(this.dashDirection,160*Math.min(this.dashTime,dt)/.15))
      this.dashTime = Math.max(0,this.dashTime-dt)
      if (this.dashTime<1e-8) this.dashTime = 0
      if (!this.reduced) this.ghosts.push({p:prev,age:0,angle:this.facing})
      this.v = zero
    } else {
      const goal = mul(unit(input.move),325)
      this.v = add(this.v,limit(sub(goal,this.v),(length(goal)?2600:1850)*dt))
      this.p = add(prev,mul(this.v,dt))
      if (length(this.v)>1) this.facing += turn(angle(this.v)-this.facing)*.23
    }
    this.p = limit(this.p,RADIUS-PLAYER)
    if (dashing) {
      this.pluck(prev)
      if (!this.dashTime && this.has('quicksilver_bobbin')) {
        // Keep both pins on fabric even when a tangential dash grazes the hoop.
        const end = this.p
        let start = sub(end,mul(this.dashDirection,140))
        if (length(start)>RADIUS) start = sub(end,mul(unit(end),140))
        this.pin(start,end)
      }
    }
    if (this.thread) {
      const ready = this.thread.ready
      const outcome = this.thread.extend(this.p)
      if (outcome) this.resolve(outcome)
      else if (!ready && this.thread.ready) this.sound('snap')
    }
  }

  private barbs() {
    if (!this.thread || !this.has('gilded_barbs')) return
    const path = [...this.thread.path,this.thread.tip]
    const touches = (p: Point,r: number) => path.some((v,i)=>i>0 && edgeDistance(p,path[i-1],v)<=r)
    for (const e of this.enemies) if (touches(e.p,e.r)) {
      this.damage(e,14*dt,'silk')
      e.slow = .18
    }
    const b = this.boss
    if (b && (touches(b.p,b.phase===1?SHEARS_R:CORE_R) || (b.phase===2 && b.blades.some(v=>touches(v,BLADE_R))))) {
      this.damageBoss(b,14*dt,false,true)
      b.slow = .18
    }
  }

  private seek(n: Needle) {
    let best = 240, steer = 0
    const consider = (target: Point) => {
      const to = sub(target,n.p)
      const delta = turn(angle(to)-angle(n.v))
      if (length(to)<best && Math.abs(delta)<.65) {
        best = length(to)
        steer = clamp(delta,-dt*2.8,dt*2.8)
      }
    }
    for (const e of this.enemies) if (!n.hits.has(e.id)) consider(e.p)
    if (this.boss && !n.hits.has(0)) consider(this.boss.p)
    if (steer) n.v = polar(angle(n.v)+steer,790)
  }

  // A piercing needle can be a repeat hit on one foe and the first hit on another.
  // The boss's blades, pivot and seam share target 0 across both phases.
  private needleDamage(n: Needle, target: number) {
    const damage = n.damage ?? PLUCK_DAMAGE
    if (n.volleyId===undefined) return damage
    let hits = this.volleyHits.get(n.volleyId)
    if (!hits) {
      hits = new Set()
      this.volleyHits.set(n.volleyId,hits)
    }
    if (hits.has(target)) return damage*.45
    hits.add(target)
    return damage
  }

  private projectiles() {
    this.needles = this.needles.filter(n=>{
      if (n.seeking) this.seek(n)
      const start = n.p, step = Math.min(n.range,790*dt)
      n.p = add(n.p,mul(n.v,step/790))
      n.range -= step
      const touches = (p: Point,r: number) => edgeDistance(p,start,n.p)<=r+n.r
      for (const e of this.enemies) {
        if (e.hp>0 && !n.hits.has(e.id) && touches(e.p,e.r)) {
          n.hits.add(e.id)
          this.damage(e,this.needleDamage(n,e.id),'needle')
        }
      }
      const b = this.boss
      if (b && !n.hits.has(0)) {
        const core = touches(b.p,b.phase===1?SHEARS_R:CORE_R)
        const tether = b.phase===2 && !n.nova &&
          (!!intersection(start,n.p,...b.blades) || edgeDistance(n.p,...b.blades)<=n.r)
        if (core || tether) {
          // A prior blade graze already consumed this needle's share of the volley.
          n.hits.add(0)
          const critical = b.phase===2 && !n.nova
          if (n.bladeDamage===undefined) this.damageBoss(b,this.needleDamage(n,0),critical)
          else if (critical) this.damageBoss(b,n.bladeDamage,'upgrade')
        } else if (b.phase===2 && n.bladeDamage===undefined && b.blades.some(v=>touches(v,BLADE_R))) {
          n.bladeDamage = this.needleDamage(n,0)
          this.damageBoss(b,n.bladeDamage,false)
        }
      }
      if (length(n.p)>=RADIUS) {
        this.spark(n.p,'rim')
        return false
      }
      return n.range>0
    })
    this.enemies = this.enemies.filter(e=>e.hp>0)
    this.finishBoss()
    for (const id of this.volleyHits.keys()) {
      if (!this.needles.some(n=>n.volleyId===id)) this.volleyHits.delete(id)
    }
    if (this.practice && !this.fighting) {
      for (const b of this.bullets) this.spark(b.p,'rim')
      this.bullets = []
      return
    }
    this.bullets = this.bullets.filter(b=>{
      if (b.curve) b.v = polar(angle(b.v)+b.curve*dt,length(b.v))
      b.p = add(b.p,mul(b.v,dt))
      if (length(b.p)>=RADIUS-b.r) {
        this.spark(b.p,'rim')
        return false
      }
      if (distance(this.p,b.p)<b.r+PLAYER && !this.invulnerable) {
        this.hit(b.p)
        return false
      }
      return true
    })
  }

  step(input: Controls) {
    if (this.result || this.draft.length) return
    if (this.freeze>0 && !this.reduced) {
      this.freeze = Math.max(0,this.freeze-dt)
      return
    }
    this.time += dt
    const tick = (n:number) => n>dt+1e-9 ? n-dt : 0
    this.banner = tick(this.banner)
    this.hurt = tick(this.hurt)
    this.cooldown = tick(this.cooldown)
    this.jam = tick(this.jam)
    this.invulnerable = tick(this.invulnerable)
    this.comboTime = tick(this.comboTime)
    if (!this.comboTime) this.resonance = Math.max(1,this.resonance-dt*.85)
    this.washes = this.washes.filter(f=>(f.age+=dt)<1.15)
    this.cuts = this.cuts.filter(f=>(f.age+=dt)<.45)
    this.bursts = this.bursts.filter(f=>(f.age+=dt)<.56)
    this.ghosts = this.ghosts.filter(f=>(f.age+=dt)<.28)
    this.tracks = this.tracks.filter(f=>(f.age+=dt)<.62)
    for (const list of [this.strings,this.fading]) {
      for (const line of list) {
        line.life -= dt
        line.vibration += dt
      }
    }
    this.fading = this.fading.filter(s=>s.life>0)
    this.strings = this.strings.filter(s=>s.life>1e-8)
    for (const echo of this.echoes) {
      echo.delay = tick(echo.delay)
      if (!echo.delay) this.cinch(echo.path,echo.damage)
      if (this.result) return
    }
    this.echoes = this.echoes.filter(e=>e.delay)
    if (input.weave && !this.held && !this.jam) {
      this.thread = new Thread(this.p,this.capacity,this.has('silk_magnet'))
      this.sound('pin')
    }
    if (!input.weave && this.thread) this.resolve(this.thread.release())
    this.held = input.weave && !this.jam
    this.move(input)
    if (this.result) return
    this.barbs()
    this.projectiles()
    if (this.result) return
    stepFoes(this)
    this.progress()
  }
}
