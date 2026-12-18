import { clamp, edgeDistance, intersection } from '../core/geometry'
import type { StringLine } from './thread'

function relic(zh: string, en: string, zhText: string, enText: string) {
  return { zh, en, zhText, enText }
}

export const RELICS = {
  double_stitch: relic('双面绣','Double Stitch',
    '收针 0.45 秒后，原地再绞一次，造成 55% 伤害。',
    'Cinch the same loop again after 0.45 s for 55% damage.'),
  gilded_barbs: relic('金芒丝','Gilded Barbs',
    '活线每秒灼伤敌人 14 点，并使其减速 35%。',
    'Live silk deals 14 damage per second and slows foes by 35%.'),
  resonant_loom: relic('共鸣织机','Resonant Loom',
    '连拨 280 范围内的琴弦，每弦发射 3 枚金针，伤害为 70%。',
    'Strings within 280 units echo a pluck with 3 needles at 70% damage.'),
  silk_magnet: relic('引丝磁针','Silk Magnet',
    '起针吸附范围扩大 60%，收针时额外吸收环外 45 范围的飞针。',
    'Extend snap reach by 60% and catch shots up to 45 units outside a loop.'),
  quicksilver_bobbin: relic('水银梭芯','Quicksilver Bobbin',
    '冲刺冷却缩短 35%，每次冲刺留下 140 长的琴弦。',
    'Dash 35% sooner and leave a 140-unit string in your wake.'),
  crimson_velvet: relic('绯绒汲灵','Crimson Velvet',
    '圈住 3 个敌人或 5 枚飞针可回复一瓣。满血时改得护盾，最多两层。',
    'Catch 3 foes or 5 shots to heal a petal. At full life, gain a ward (max 2).'),
  brocade_nova: relic('云锦绽放','Brocade Nova',
    '每个被收针击败的敌人向四周射出 6 枚金针，每枚造成 22 点伤害。',
    'Each cinch kill fires 6 piercing needles in a circle for 22 damage each.'),
  koto_harmonics: relic('古筝泛音','Koto Harmonics',
    '每弦可拨 3 次，持续 7.2 秒。直拨发射 8 枚追踪金针，连拨 5 枚。',
    '3 charges for 7.2 s. Fire 8 seeking needles per pluck or 5 per echo.'),
  sovereign_thread: relic('帝王金线','Sovereign Thread',
    '线长增加 45%。环越大、共鸣越高，收针伤害越高，最多增加 75%。',
    'Weave 45% farther. Area and Resonance add up to 75% cinch damage.'),
}
export type Relic = keyof typeof RELICS
export const relicIds = Object.keys(RELICS) as Relic[]

export function offers(owned: Relic[], random: () => number) {
  const fresh = relicIds.filter(id => !owned.includes(id))
  const repeats = owned.slice()
  // Draw without replacement. Once the collection fills, offer mending instead.
  return Array.from({length:3}, () => {
    const pool = fresh.length ? fresh : repeats
    return pool.splice(Math.floor(random()*pool.length),1)[0]
  })
}

export function sovereignBonus(area: number, resonance: number) {
  // A 1,740-unit circular loop encloses about 241,000 square units.
  return .75 * clamp(.6 * area / 240000 + .4 * (resonance-1) / 7, 0, 1)
}

export function withinReach(a: StringLine, b: StringLine) {
  if (intersection(a.a,a.b,b.a,b.b)) return true
  return Math.min(edgeDistance(a.a,b.a,b.b),edgeDistance(a.b,b.a,b.b),
    edgeDistance(b.a,a.a,a.b),edgeDistance(b.b,a.a,a.b)) <= 280
}
