/** Reproducible stills assembled only on an explicit QA call. All effects use combat code. */
import { add, angle, mul, polar, sub, type Point } from '../core/geometry'
import { idle, Loom } from './loom'
import { Thread } from './thread'
import { boss, split, stepFoes } from './foes'
import { relicIds } from './relics'
import { ACT_V_HP } from './waves'

export type Scene = 'title' | 'weaving' | 'cinch' | 'pluck' | 'combat_snip_spool' | 'relic_draft'
  | 'boss_phase1' | 'boss_phase2' | 'victory' | 'endless' | 'defeat' | 'shatter'
  | 'draft_silk' | 'draft_harp' | 'draft_repeat' | 'snip'
  | 'ribbon' | 'ribbon_boss' | 'ribbon_endless'
const p = (x: number, y: number) => ({x,y})

function curl(center: Point, r: number, span = 2*Math.PI) {
  return Array.from({length:82},(_,i)=>{
    const a = -.92 + i*span/81
    const radius = r * (1 + .073*Math.cos(a*3+.8) + .044*Math.sin(a*5))
    const q = polar(a,radius)
    return add(center,p(q.x,q.y*.89))
  })
}

function flower(g: Loom, center: Point, r: number) {
  g.beetle(center)
  g.cinch(curl(center,r))
  for (let i=0;i<165;i++) g.step(idle)
}

function targets(g: Loom, positions: number[][]) {
  for (const [x,y] of positions) g.beetle(p(x,y))
}

function fan(g: Loom, origin: Point, phase: number, r: number) {
  for (let i=-2;i<=2;i++) {
    const d = polar(phase + i*.18)
    g.bullets.push({p:add(origin,mul(d,r)),v:mul(d,110),r:7})
  }
}

export function scene(name: Scene): Loom | null {
  if (name === 'title') return null
  if (name.startsWith('ribbon')) {
    const g = new Loom(false,name==='ribbon_endless'?'endless':'campaign')
    if (name==='ribbon_boss') g.act = 5
    if (name==='ribbon_endless') g.wave = 5
    g.beginWave()
    for (let i=0;i<78;i++) g.step(idle)
    return g
  }
  if (name!=='weaving' && name!=='cinch' && name!=='pluck') return secondAct(name)
  const g = new Loom(false)
  g.wave = 2
  if (name === 'weaving') {
    const path = curl(p(-30,-42),185,5.56)
    g.p = path.at(-1)!
    g.facing = angle(sub(g.p,path.at(-2)!))
    targets(g,[[-98,-79],[18,-58],[-46,26],[217,-146],[216,109],[-228,176]])
    g.resolve({kind:'string',a:p(-131,246),b:p(280,159)})
    g.thread = new Thread(path[0])
    for (const end of path.slice(1)) g.thread.extend(end)
    fan(g,p(-312,-36),.1,375)
  } else if (name === 'cinch') {
    flower(g,p(-162,101),136)
    flower(g,p(106,185),124)
    const path = curl(p(40,-96),185)
    g.p = path[0]
    g.facing = .53
    targets(g,[[-49,-136],[132,-54],[12,-18],[-256,-55],[263,65],[-77,300]])
    fan(g,p(65,-355),1.72,260)
    g.cinch(path)
    for (let i=0;i<19;i++) g.step(idle)
  } else {
    flower(g,p(-162,-106),119)
    const a = p(-225,125), b = p(225,65)
    g.resolve({kind:'string',a,b})
    const d = polar(angle(sub(b,a))-Math.PI/2+.82)
    g.p = add(p(6,95),mul(d,-123))
    targets(g,[[-151,-152],[-34,-176],[91,-140],[217,-54],[-234,27],[181,210]])
    fan(g,p(359,-40),-2.84,165)
    g.step({move:d,weave:false,dash:true})
    for (let i=0;i<32;i++) g.step(idle)
  }
  g.sounds = []
  return g
}

function secondAct(name: Scene) {
  const g = new Loom(false,name==='endless'||name==='draft_repeat'?'endless':'campaign')
  for (const [x,y,r] of [[-153,132,110],[143,144,120],[85,-174,112],[-160,-95,115]]) flower(g,p(x,y),r)
  g.act = 4
  g.wave = 2
  g.score = 14820
  g.loops = 26
  g.kills = 38
  g.plucks = 17
  g.converted = 41
  g.time = 218.55
  g.resonance = 5
  g.relics = ['gilded_barbs','koto_harmonics','crimson_velvet']
  g.hp = 4
  if (name==='relic_draft' || name==='draft_silk' || name==='draft_harp' || name==='draft_repeat') {
    g.draft = name==='draft_silk' ? ['silk_magnet','crimson_velvet','gilded_barbs']
      : name==='draft_harp' ? ['koto_harmonics','quicksilver_bobbin','resonant_loom']
      : ['double_stitch','brocade_nova','sovereign_thread']
    if (name==='draft_repeat') {
      g.relics = relicIds.slice()
      g.wave = 20
    } else g.relics = relicIds.filter(id=>!g.draft.includes(id)).slice(0,3)
  } else if (name==='combat_snip_spool' || name==='shatter' || name==='snip') {
    g.p = p(80,180)
    g.facing = -.7
    const spool = g.spawnEnemy('spool',p(229,-127))
    spool.cooldown = 0
    stepFoes(g)
    for (let i=0; i<88; i++) g.step(idle)
    if (name==='shatter') {
      g.spawnEnemy('warden',p(76,34))
      g.spawnEnemy('moth',p(-137,-202))
      targets(g,[[-226,-47],[-114,127],[-72,298]])
      const path = curl(p(122,8),137)
      g.p = path[0]
      g.cinch(path)
      for (let i=0;i<21;i++) g.step(idle)
      g.sounds = []
      return g
    }
    const weaving = {...idle,weave:true}
    if (name==='snip') g.step(weaving)
    g.thread = new Thread(p(-180,-95))
    for (const q of [p(-207,-35),p(-218,39),p(-191,132),p(-130,190),p(-34,213),g.p])
      g.thread.extend(q)
    const moth = g.spawnEnemy('moth',p(-84,-221))
    g.spawnEnemy('warden',p(-92,25))
    const cracked = g.spawnEnemy('warden',p(204,104))
    cracked.hp = 55
    cracked.cracked = 2.9
    targets(g,[[-266,-122],[7,-99],[-72,298]])
    stepFoes(g)
    moth.timer = .24
    if (name==='snip') {
      for (let i=0;i<200 && !g.jam;i++) g.step(weaving)
      for (let i=0;i<19;i++) g.step(weaving)
    }
  } else if (name==='endless') {
    g.wave = 21
    g.relics = relicIds.slice()
    g.beginWave()
  } else if (name==='defeat') {
    g.hp = 1
    g.hit(p(0,0))
  } else {
    g.act = 5
    g.wave = 1
    g.relics.push('resonant_loom')
    g.hp = 5
    g.wards = 1
    g.boss = boss(ACT_V_HP)
    const b = g.boss
    b.hp = 732
    g.p = p(103,237)
    g.facing = -1.3
    g.resolve({kind:'string',a:p(-240,188),b:p(178,122)})
    if (name==='boss_phase1') {
      b.p = p(-41,-123)
      b.facing = Math.PI/2-.17
      b.state = 'corridor'
      b.timer = .24
      b.sentinels = [0,1,2].map(i=>add(b.p,polar(-Math.PI/2+i*2*Math.PI/3,158)))
      fan(g,p(204,-250),1.5,256)
    } else {
      b.hp = 346
      split(g,b)
      b.transition = 0
      b.p = p(0,-45)
      b.spin = -.22
      b.blades = [add(b.p,polar(b.spin,165)),add(b.p,polar(b.spin+Math.PI,165))]
      for (let i=0;i<9;i++) {
        const d = polar(.35+i*2*Math.PI/9)
        g.bullets.push({p:add(b.p,mul(d,226)),v:mul(d,115),r:7,curve:.18})
      }
      if (name==='victory') {
        b.hp = 50
        g.kills = 54 // Fifty campaign foes and four summoned moths before the finishing hit.
        g.time = 387.6
        g.cinch(curl(p(65,-45),171))
      }
    }
  }
  g.sounds = []
  return g
}
