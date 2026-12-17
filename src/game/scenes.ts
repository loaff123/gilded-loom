/** Reproducible stills assembled only on an explicit QA call. All effects use combat code. */
import { add, angle, mul, polar, sub, type Point } from '../core/geometry'
import { idle, Loom } from './loom'
import { Thread } from './thread'

export type Scene = 'title' | 'weaving' | 'cinch' | 'pluck'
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
