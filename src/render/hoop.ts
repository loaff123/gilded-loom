import { randomSeed } from '../core/clock'
import { add, polar, zero } from '../core/geometry'
import { RADIUS, type Loom } from '../game/loom'
import { C, SCALE, TAU, GILT, halo, line, ring, sprite, star, stops, surface, type Art, type Pen } from './draw'

function border(c: Pen) {
  c.strokeStyle = '#cf975c9c'
  c.lineWidth = 1
  c.strokeRect(16,16,1248,688)
  c.strokeStyle = '#e3b96d57'
  c.lineWidth = .7
  c.strokeRect(20,20,1240,680)
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    c.save()
    c.translate(640-sx*624,360-sy*344)
    c.scale(sx,sy)
    for (let i=0;i<2;i++) {
      c.beginPath()
      c.moveTo(0,72)
      c.bezierCurveTo(3,38,31,42,23,22)
      c.bezierCurveTo(14,9,7,34,18,28)
      c.strokeStyle = '#f6c577'
      c.lineWidth = 1.25
      c.stroke()
      line(c,[{x:0,y:48},{x:10,y:40},{x:10,y:10},{x:40,y:10}],GILT,1)
      star(c,{x:0,y:79},4,GILT)
      c.transform(0,1,1,0,0,0)
    }
    star(c,{x:0,y:0},6)
    c.restore()
  }
}

function frame(c: Pen, r: number) {
  const random = randomSeed(1024)
  const metal = stops(c.createConicGradient(-.6,0,0),
    '#80572e #ffdc8c #b77431 #ffdd8c #9a5d2b #70401f #ffedac #df9944 #fff1ac #be8542 #80572e')
  const wood = stops(c.createRadialGradient(0,0,r,0,0,r+22),
    '#170f19 #ffc969 #42201b #68351f #99542d #632d1a #a76d3c #301921 #d19b5d #241323')
  ring(c,zero,r+11,wood,22)
  for (let j=0; j<300; j++) {
    const start = random()*TAU, radius = r+5+random()*11
    c.beginPath()
    c.arc(0,.65*Math.sin(j),radius,start,start+random()*.67)
    c.strokeStyle = j%2 ? '#260f1449' : '#f1aa552d'
    c.lineWidth = .35+random()*.85
    c.stroke()
  }
  for (const [offset,w] of [[1,2],[4,1],[17,1],[20,2.5]]) ring(c,zero,r+offset,metal,w)
  for (let i=0; i<240; i++) {
    const a = i * TAU/240
    const major = i%5 === 0
    line(c,[polar(a,r+5.2),polar(a,r+(major?14:9))],major?metal:'#e8b468ad',major?1.35:.85)
    if (i%20 === 0) {
      const p = polar(a,r+10)
      halo(c,p,10,'#380f06')
      star(c,p,6,'#ffde84')
      star(c,p,3,'#6e2a16')
      line(c,[polar(a,r-6),polar(a,r-15)],GILT,1.6)
      star(c,polar(a,r-18),3.5,GILT)
    }
  }
  const dark = stops(c.createRadialGradient(0,0,r-36,0,0,r),'#05031900 #0605101d #000311bd')
  ring(c,zero,r-18,dark,36)
}

export function backdrop(art: Art, title: boolean) {
  const c = surface(1280,720)
  const r = title ? 301 : RADIUS*SCALE
  const y = title ? 366 : C.y
  const fabric = c.createPattern(art.velvet_tile,'repeat')!
  c.fillStyle = fabric
  c.fillRect(0,0,1280,720)
  c.fillStyle = '#03061673'
  c.fillRect(0,0,1280,720)
  for (const x of [122,1158]) halo(c,{x,y:365},354,title?'#22526375':'#14405258')
  c.globalAlpha = title ? .94 : .42
  c.drawImage(art.garden,0,0)
  c.globalAlpha = 1
  const vignette = stops(c.createRadialGradient(640,360,305,640,360,740),
    '#0f0a2000 #07152b00 #0e10202a #0205177d')
  c.fillStyle = vignette
  c.fillRect(0,0,1280,720)
  if (!title) {
    for (const x of [130,1150]) {
      halo(c,{x,y:108},244,'#06091afc')
      halo(c,{x,y:84},213,'#06091aef')
    }
    halo(c,{x:173,y:346},211,'#0b1022e3')
  }
  border(c)
  c.save()
  c.translate(640,y)
  c.shadowColor = '#01030a'
  c.shadowBlur = 53
  c.shadowOffsetY = 20
  ring(c,zero,r+1,'#05050c',44)
  c.shadowColor = 'transparent'
  c.beginPath()
  c.arc(0,0,r,0,TAU)
  c.fillStyle = fabric
  c.fill()
  halo(c,{x:-12,y:-18},r+14,title?'#14375d8a':'#29496e5e')
  if (title) {
    for (let i=0;i<80;i++) {
      const a = i*TAU/80
      line(c,[polar(a,r-36),polar(a,191+19*Math.cos(5*a))],'#ddb3650f',.9)
    }
    for (const offset of [19,25,34]) ring(c,zero,r-offset,'#d2a76457',.8)
    for (let i=0;i<32;i++) {
      const a = i*TAU/32
      star(c,polar(a,r-25),i%4 ? 2.6 : 6,'#ffd392b0')
    }
  } else {
    for (const ratio of [.35,.68,.93]) {
      c.setLineDash([5,5])
      ring(c,zero,r*ratio,'#f1c67743',1.15)
      c.setLineDash([])
      for (let i=0;i<12;i++) star(c,polar(i*TAU/12,r*ratio),3.5,'#f2c27973')
    }
    c.globalAlpha = .07
    sprite(c,art.stamp_chrysanthemum,zero,133)
    c.globalAlpha = 1
  }
  frame(c,r)
  c.fillStyle = '#190e14'
  c.fillRect(-3,-r-21,6,22)
  sprite(c,art.hoop_clasp,{x:0,y:-r-26},title?119:108)
  c.restore()
  return c.canvas
}

/** Ink each completed motif exactly once. Resizing the screen never clears this layer. */
export class Tapestry {
  private c = surface(RADIUS*2,RADIUS*2)
  private game?: Loom
  private count = 0

  draw(target: Pen, art: Art, game: Loom) {
    const c = this.c
    if (this.game !== game) {
      this.count = 0
      this.game = game
      c.clearRect(0,0,RADIUS*2,RADIUS*2)
    }
    c.save()
    c.translate(RADIUS,RADIUS)
    while (this.count < game.stamps.length) {
      const mark = game.stamps[this.count++]
      sprite(c,art[`stamp_${mark.motif}`],mark.p,2*mark.r,mark.rotation)
    }
    c.restore()
    target.save()
    target.beginPath()
    target.arc(0,0,RADIUS,0,TAU)
    target.clip()
    target.globalAlpha = game.result==='victory' ? .65 : .26
    target.drawImage(c.canvas,-RADIUS,-RADIUS,RADIUS*2,RADIUS*2)
    const finalMark = game.stamps.at(-1)
    if (game.result==='victory' && finalMark?.motif==='peony') {
      // Burnish the last stitch while retaining the player's border of earlier flowers.
      target.globalAlpha = .92
      sprite(target,art.stamp_peony,finalMark.p,2*finalMark.r,finalMark.rotation)
      for (let i=0;i<36;i++) {
        const a = i*TAU/36
        const offset = polar(a,finalMark.r*(1+.077*Math.cos(6*a)))
        // Keep the top arc for the calligraphy and the bottom arc for the relics.
        if (Math.abs(offset.y) > .9*finalMark.r) continue
        const p = add(finalMark.p,offset)
        halo(target,p,14,'#ffb13699')
        star(target,p,i%3===0?8:4)
      }
    }
    target.restore()
  }
}
