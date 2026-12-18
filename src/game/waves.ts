import type { EnemyKind } from './foes'
import { angle, polar } from '../core/geometry'
import type { Loom } from './loom'

export const ACT_V_HP = 1200
export const ACTS = [
  ['初针','First Stitch'], ['银剪','Silver Blades'], ['荆轴','Briar Spools'],
  ['铜盾','Brass Bastion'], ['绯红剪皇','The Crimson Shears'],
]

const rosters: EnemyKind[][][] = [
  [Array(3).fill('beetle'), Array(6).fill('beetle')],
  [['beetle','beetle','moth','beetle','beetle'],['moth','beetle','beetle','beetle','beetle','beetle','moth']],
  [['spool','beetle','moth','beetle','beetle','spool'],['beetle','moth','spool','beetle','beetle','spool','moth','beetle']],
  [['beetle','spool','warden','beetle','moth','beetle'],['moth','warden','spool','beetle','beetle','beetle','spool','warden','moth']],
]

export function isBossWave(g: Loom) {
  return g.mode==='campaign' ? g.act===5 : g.wave%5===0
}

export function populate(g: Loom) {
  const endless = g.mode==='endless'
  const stage = endless ? Math.min(4,Math.ceil(g.wave/2)) : g.act
  const pack = rosters[stage-1][(g.wave-1)%2].slice()
  if (endless) {
    // Repeating formations with a distinct pressure modifier and rising durability.
    const type: EnemyKind = (['beetle','moth','spool','warden'] as const)[(g.wave-1)%4]
    for (let i=0; i<Math.min(6,Math.floor(g.wave/3)); i++) pack.push(i%2?'beetle':type)
  }
  const first = stage===1 && g.wave===1
  const away = angle(g.p) + Math.PI
  const gap = first ? .52 : stage===1 ? .8 : 4.55/(pack.length-1)
  pack.forEach((kind,i)=>{
    const a = away + (i-(pack.length-1)/2)*gap
    const e = g.spawnEnemy(kind,polar(a,first ? 222 : 347))
    if (endless) e.hp = e.maxHp = Math.round(e.maxHp * (1+.045*(g.wave-1)))
  })
}
