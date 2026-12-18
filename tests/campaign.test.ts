import { afterEach, describe, expect, it, vi } from 'vitest'
import { angle, distance, length, sub, zero, type Point } from '../src/core/geometry'
import { Loom, idle } from '../src/game/loom'
import { relicIds, type Relic } from '../src/game/relics'
import { cursorPosition } from '../src/ui/input'
import { loadRecords, remember } from '../src/ui/settings'

const p = (x:number,y:number) => ({x,y})
const sweep = [p(-400,-400),p(400,-400),p(400,400),p(-400,400)]
function tick(g:Loom,n:number) {
  for (let i=0;i<n;i++) g.step(idle)
}

// Isolate progression from steering. Use combat damage and normal transition timers.
function clearWave(g:Loom) {
  expect(g.fighting).toBe(true)
  for (let i=0;i<25 && g.fighting;i++) g.cinch(sweep)
  expect(g.fighting).toBe(false)
  tick(g,151)
}

// Both input replays start with seed 9 and the same Act I lassos.
const keys = [p(1,0),p(1,1),p(0,1),p(-1,1),p(-1,0),p(-1,-1),p(0,-1),p(1,-1)]
function opening() {
  const g = new Loom(true,'campaign',9)
  const walk = (index:number,n:number,weave=false,dash=false) => {
    const move = keys[(index+16)%8]
    for (let i=0;i<n;i++) g.step({move,weave,dash:dash && i===0})
  }
  for (let i=0;i<9 && !g.result && !g.draft.length;i++) {
    for (const index of [0,6,4,2]) walk(index,94,true)
    walk(0,1)
  }
  expect(g.draft).toHaveLength(3)
  return {g,walk}
}

describe('the five-act campaign',()=>{
  it('stops the old seed-9 chain-pluck rush that previously won in 59.1 seconds',()=>{
    const {g,walk} = opening()
    const heading = (to:Point) => 8+Math.round(angle(sub(to,g.p))*4/Math.PI)
    const nearest = () => g.boss?.p ?? g.enemies.map(e=>e.p)
      .sort((a,b)=>distance(a,g.p)-distance(b,g.p))[0]
    const picks = ['koto_harmonics','resonant_loom','quicksilver_bobbin','crimson_velvet'] as const
    let side = 1
    for (let i=0;i<300 && !g.result;i++) {
      if (g.draft.length) {
        const index = g.draft.indexOf(picks[g.act-1])
        expect(index).toBeGreaterThanOrEqual(0)
        g.pick(index)
      }
      if (!g.fighting) { tick(g,30); continue }
      const target = nearest()
      const aim = heading(target)
      // Take a retreat step while the remaining cooldown exceeds the next setup.
      for (let j=0;j<Math.ceil(g.cooldown*120)-83;j++) walk(aim+4,1)
      walk(aim+2*side,46,true)
      walk(aim-3*side,37)
      g.step({...idle,dash:true,move:keys[heading(nearest()??target)%8]})
      tick(g,17)
      side *= -1
    }
    expect(g.result).toBe('defeat')
    expect(g.plucks).toBeGreaterThan(20)
    expect(g.loops).toBe(3)
  })

  it('wins seed 9 by cinching and plucking in every later act with movement and draft inputs only',()=>{
    const {g,walk} = opening()
    // Recorded keyboard patterns. The digit is an eight-way heading clockwise
    // from east. Uppercase reverses the turn. L and B are short and broad
    // rectangles, P pins a string, backs off diagonally and dashes across it.
    const replay: [Relic,string][] = [
      ['double_stitch',    'L3 B7 B3 l1 p7 P1 P6 P5 p2 p7 P6 p7 P6 P3'],
      ['brocade_nova',     'L5 b6 l3 L4 b6 B0 b0 b6 p3 P4 l2 B6 L7 L6 b2 b7 l0'],
      ['silk_magnet',      'l2 L7 b2 L6 P4 p2 l0 b0 l7 B3 B2 B3 B3 B0 b0 b0 l0'],
      ['sovereign_thread', 'b2 b4 b1 P5 L5 P6 B3 b1 p0 L6 b7 b0 l0'],
    ]
    function waitForWave() {
      for (let i=0;i<180 && !g.fighting && !g.result && !g.draft.length;i++) g.step(idle)
    }
    for (const [card,sequence] of replay) {
      expect(g.draft).toContain(card)
      g.pick(g.draft.indexOf(card))
      const before = {loops:g.loops,plucks:g.plucks}
      for (const [pattern,digit] of sequence.split(' ')) {
        waitForWave()
        const d = Number(digit)
        const turn = pattern===pattern.toUpperCase() ? -1 : 1
        if (pattern.toLowerCase()==='p') {
          walk(d+2*turn,46,true)
          walk(d-3*turn,37)
          walk(d,18,false,true)
        } else {
          for (let i=0;i<110 && g.cooldown && g.fighting;i++) g.step(idle)
          if (!g.fighting) continue
          const duration = pattern.toLowerCase()==='l' ? 86 : 107
          walk(d,18,true,true)
          walk(d+2*turn,duration,true)
          walk(d+4,18,true,true)
          walk(d+6*turn,duration,true)
          tick(g,22)
        }
      }
      waitForWave()
      expect(g.loops).toBeGreaterThan(before.loops)
      expect(g.plucks).toBeGreaterThan(before.plucks)
    }
    console.info({time:g.time,kills:g.kills,plucks:g.plucks,hp:g.hp,loops:g.loops,converted:g.converted})
    expect(g.result).toBe('victory')
    expect(g.relics).toEqual(replay.map(([card])=>card))
    expect(g.hp).toBeGreaterThan(0)
    expect(g.converted).toBeGreaterThan(10)
    expect(g.loops).toBeGreaterThanOrEqual(20)
    expect(g.plucks).toBeGreaterThanOrEqual(10)
    expect(g.sounds.some(s=>s.cue==='phase')).toBe(true)
    expect(g.stamps.at(-1)?.motif).toBe('peony')
  })

  it('introduces each roster, freezes for each draft and reaches the Imperial Peony',()=>{
    const g = new Loom()
    g.reduced = true
    const roster = ['beetle','moth','spool','warden']
    for (let act=1;act<=4;act++) {
      for (let wave=1;wave<=2;wave++) {
        expect([g.act,g.wave]).toEqual([act,wave])
        expect(g.tension).toBe(act===4 && wave===2)
        expect(g.banner).toBe(wave===1 ? 1.6 : 0)
        expect(g.boss).toBeUndefined()
        expect(g.draft).toEqual([])
        expect(new Set(g.enemies.map(e=>e.kind))).toEqual(new Set(roster.slice(0,act)))
        expect(g.enemies).toHaveLength([[3,6],[5,7],[6,8],[6,9]][act-1][wave-1])
        clearWave(g)
      }
      expect(new Set(g.draft).size).toBe(3)
      expect(g.draft.some(id=>g.has(id))).toBe(false)
      const time = g.time
      g.pick(3)
      tick(g,600)
      expect(g.time).toBe(time)
      const index = act%3, choice = g.draft[index]
      g.pick(index)
      expect(g.relics.at(-1)).toBe(choice)
      expect(g.relics).toHaveLength(act)
      expect(g.draft).toEqual([])
    }
    expect(g.act).toBe(5)
    expect(g.banner).toBe(1.6)
    expect(g.tension).toBe(true)
    expect(g.boss?.hp).toBe(1200)
    clearWave(g)
    expect(g.result).toBe('victory')
    expect(g.stamps.at(-1)).toMatchObject({motif:'peony',p:p(0,28),r:246})
    for (const cue of ['clear','draft','pick']) expect(g.sounds.filter(s=>s.cue===cue)).toHaveLength(4)
    expect(g.sounds.at(-1)?.cue).toBe('victory')
  })

  it('stops play on defeat without granting a draft, a victory or a boss stamp',()=>{
    const g = new Loom()
    tick(g,120*30)
    expect(g.result).toBe('defeat')
    expect(g.hp).toBe(0)
    const time = g.time
    g.step({...idle,weave:true,dash:true})
    expect(g.time).toBe(time)
    expect(g.draft).toHaveLength(0)
    expect(g.stamps).toHaveLength(0)
    expect(g.sounds.some(s=>s.cue==='victory')).toBe(false)
  })
})

describe('Endless Loom',()=>{
  it('escalates past a full collection, with ten drafts and four mini-bosses through wave 20',()=>{
    const g = new Loom(true,'endless')
    g.reduced = true
    let previousHP = 0, previousBoss = 0
    for (let wave=1;wave<=20;wave++) {
      expect(g.wave).toBe(wave)
      expect(g.banner).toBeGreaterThan(0)
      expect(g.tension).toBe(wave>=5)
      if (wave%5===0) {
        expect(g.boss!.maxHp).toBeGreaterThan(previousBoss)
        expect(g.boss!.maxHp).toBe(Math.round((325+15*wave)*1200/950))
        previousBoss = g.boss!.maxHp
        expect(g.enemies).toHaveLength(0)
      } else {
        expect(g.boss).toBeUndefined()
        const beetle = g.enemies.find(e=>e.kind==='beetle')!
        expect(beetle.hp).toBeGreaterThan(previousHP)
        previousHP = beetle.hp
      }
      clearWave(g)
      expect(g.result).toBeNull()
      if (wave%2) {
        expect(g.draft).toHaveLength(0)
        continue
      }
      expect(new Set(g.draft).size).toBe(3)
      if (wave<20) expect(g.has(g.draft[0])).toBe(false)
      else {
        expect(new Set(g.relics)).toEqual(new Set(relicIds))
        expect(g.draft.every(id=>g.has(id))).toBe(true)
        g.hp = 3
      }
      const score = g.score
      g.pick(0)
      if (wave===20) {
        expect(g.score).toBe(score+500)
        expect(g.hp).toBe(4)
      }
    }
    expect(g.wave).toBe(21)
    expect(g.relics).toHaveLength(9)
    expect(g.stamps.filter(s=>s.motif==='peony')).toHaveLength(4)
    expect(g.sounds.filter(s=>s.cue==='draft')).toHaveLength(10)
    expect(g.sounds.some(s=>s.cue==='victory')).toBe(false)
  })

  it('removes active thread and dash before repositioning for wave 10 without a draft',()=>{
    const g = new Loom(false,'endless')
    g.p = p(0,-230)
    g.step({...idle,weave:true,dash:true})
    expect(g.thread).toBeDefined()
    expect(g.dashTime).toBeGreaterThan(0)
    g.wave = 10
    g.beginWave()
    expect(g.thread).toBeUndefined()
    expect(g.dashTime).toBe(0)
    g.step({...idle,weave:true})
    expect(g.thread?.used).toBe(0)
    expect(g.strings).toHaveLength(0)
    expect(g.boss).toBeDefined()
  })
})

describe('dash direction',()=>{
  it('uses the cursor only when stationary and keeps keyboard-only facing',()=>{
    const g = new Loom(false)
    g.step({...idle,aim:p(100,116),dash:true})
    expect(g.dashDirection).toEqual(p(1,0))
    const moving = new Loom(false)
    moving.step({...idle,aim:p(100,116),dash:true,move:p(-1,0)})
    expect(moving.dashDirection).toEqual(p(-1,0))
    const keyboard = new Loom(false)
    keyboard.facing = Math.PI/4
    keyboard.step({...idle,dash:true})
    expect(keyboard.dashDirection.x).toBeCloseTo(Math.SQRT1_2)
    expect(keyboard.dashDirection.y).toBeCloseTo(Math.SQRT1_2)
  })
  it('normalizes letterboxing and clamps pointer positions to the fabric',()=>{
    const bounds = {left:0,top:30,width:960,height:540}
    expect(cursorPosition(480,293.25,bounds)).toEqual(zero)
    expect(length(cursorPosition(1,30,bounds))).toBeCloseTo(390)
  })
})

describe('local records',()=>{
  afterEach(()=>vi.unstubAllGlobals())
  it('retains separate highs through reload and counts only the fastest victory',()=>{
    const storage = new Map<string,string>()
    vi.stubGlobal('localStorage',{getItem:storage.get.bind(storage),setItem:storage.set.bind(storage)})
    const best = loadRecords()
    const campaign = new Loom(), endless = new Loom(true,'endless')
    for (const seconds of [590,427,480]) {
      Object.assign(campaign,{time:seconds,score:seconds*50,act:5,result:'victory'})
      remember(campaign,best)
    }
    Object.assign(campaign,{time:102,result:'defeat',score:100,act:2})
    remember(campaign,best)
    Object.assign(endless,{wave:11,score:31250})
    remember(endless,best)
    remember(new Loom(true,'endless'),best)
    expect(loadRecords()).toEqual({campaign:29500,time:427,act:5,wave:11,endless:31250})
  })
  it('keeps session scores accessible when storage is denied or corrupt',()=>{
    vi.stubGlobal('localStorage',{getItem:()=>'{',setItem:()=>{ throw new Error('denied') }})
    const best = loadRecords(), g = new Loom()
    g.score = 270
    remember(g,best)
    expect(best.campaign).toBe(270)
    expect(best.time).toBe(0)
  })
})
