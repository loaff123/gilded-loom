import { randomSeed } from '../core/clock'
import { add, clamp, polar, zero } from '../core/geometry'
import type { Loom } from '../game/loom'
import { ACTS } from '../game/waves'
import { copy, stageName } from '../ui/i18n'
import { action, braid } from './action'
import { C, DISPLAY, GILT, MINT, PAPER, SANS, SCALE, SERIF, halo, label, line,
  ornament, ring, sprite, star, stops, type Art, type Pen } from './draw'
import { backdrop, Tapestry } from './hoop'

function title(c: Pen, art: Art, t: number, zh: boolean) {
  c.save()
  const breath = Math.sin(t*1.32)
  halo(c,{x:640,y:218},207+10*breath,'#38607b3b')
  // One long curl of thread, with the shuttle riding its leading end.
  const orbit = (u: number) => ({
    x: 640 + Math.cos(u)*211,
    y: 191 + Math.sin(u)*52 + Math.cos(u)*26 + 4*breath,
  })
  const a = -.52 + .14*Math.sin(t*.7)
  const trail = Array.from({length:82},(_,i)=>orbit(a-4.41+i*4.41/81))
  c.globalAlpha = .86
  braid(c,trail,t,.4)
  c.globalAlpha = 1
  sprite(c,art.brass_pin,trail[0],13)
  star(c,add(trail[0],{x:-2,y:-3}),4)
  const p = orbit(a)
  halo(c,p,40,'#ffa73080')
  sprite(c,art.shuttle,p,60,.54+breath*.05)
  star(c,{x:p.x+24,y:p.y+15},7)
  sprite(c,art.crest,{x:640,y:182+3*breath},345)
  const gold = stops(c.createLinearGradient(0,263,0,361),
    '#fff7b0 #ffe4a2 #fff5bc #e99f3f #ffe596 #b8732a')
  const heading = copy(zh).title.toUpperCase()
  c.font = zh ? 'bold 99px '+DISPLAY : 'bold 53px Georgia,serif'
  c.letterSpacing = zh?'8px':'3px'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.shadowColor = '#0a0917'
  c.shadowBlur = 12
  c.shadowOffsetY = 5
  c.fillStyle = '#6c3517'
  c.fillText(heading,644,317)
  c.shadowColor = '#ffaf343b'
  c.shadowOffsetY = 0
  c.shadowBlur = 24
  c.fillStyle = gold
  c.fillText(heading,644,314)
  c.shadowBlur = 0
  c.letterSpacing = zh?'7px':'10px'
  label(c,copy(!zh).title.toUpperCase(),644,386,zh?'21px Georgia,serif':'bold 31px '+DISPLAY,'#efc97f')
  c.letterSpacing = '0px'
  for (const s of [-1,1]) {
    c.save()
    c.translate(640+s*(zh?143:104),386)
    c.scale(s,1)
    star(c,zero,5)
    line(c,[{x:10,y:0},{x:75,y:0}],stops(c.createLinearGradient(10,0,75,0),'#efbe66 #e8b95500'),1)
    c.restore()
  }
  ornament(c,640,603,104)
  c.restore()
}

function petals(c: Pen, g: Loom) {
  for (let i=0;i<5;i++) {
    c.save()
    c.translate(67+i*36,66)
    c.rotate(.26)
    const lit = i < g.hp
    if (lit) halo(c,zero,26,'#f9664769')
    c.beginPath()
    c.moveTo(0,-15)
    c.bezierCurveTo(18,-2,10,10,0,14)
    c.bezierCurveTo(-11,10,-17,0,0,-15)
    c.fillStyle = lit ? stops(c.createLinearGradient(-9,-12,9,11),'#fff4cb #ff9583 #ed3457 #771637') : '#20253d'
    c.strokeStyle = lit ? '#ffdc96' : '#8e775e'
    c.lineWidth = 1.65
    c.fill()
    c.stroke()
    if (lit) {
      line(c,[{x:0,y:12},{x:-2,y:-6}],'#ffdda699',1)
      star(c,{x:-3,y:-5},3.6)
    }
    c.restore()
  }
}

function hint(c: Pen, art: Art, g: Loom, zh: boolean, t: number) {
  if (g.plucks && g.loops) return
  c.save()
  c.translate(168,326)
  const string = !g.plucks && (g.strings.length || g.loops)
  halo(c,zero,164,'#050b1cee')
  if (string) {
    const a = {x:-56,y:-36}, b = {x:56,y:-36}
    line(c,[a,b],MINT,2)
    sprite(c,art.brass_pin,a,17)
    sprite(c,art.brass_pin,b,17)
    const q = {x:0,y:-36 + 28*Math.cos(t*2.8)}
    c.setLineDash([3,4])
    line(c,[{x:0,y:3},{x:0,y:-78}],PAPER,1.8)
    c.setLineDash([])
    sprite(c,art.shuttle,q,34,-Math.PI/2)
  } else {
    const path = Array.from({length:51},(_,i)=>add({x:0,y:-36},polar(.62+i*.109,33)))
    c.setLineDash([4,3])
    line(c,path,GILT,1.7)
    c.setLineDash([])
    sprite(c,art.burr_beetle,{x:0,y:-36},27,.23)
    sprite(c,art.brass_pin,path[0],14)
    const k = Math.floor((t*.36+.85)%1*50)
    sprite(c,art.shuttle,path[k],29,.62+k*.109+Math.PI/2)
  }
  const words = copy(zh)
  label(c,string ? words.pluck : words.loop,0,35,
    'bold 25px '+(zh?DISPLAY:'Georgia'),string?MINT:PAPER)
  ornament(c,0,60,91)
  const steps = string ? [words.pinHint,words.dashHint] : [words.moveHint,words.loopHint]
  steps.forEach((text,i)=>label(c,text,0,87+24*i,'16px '+SANS,'#f5e1c3'))
  c.restore()
}

function rightWing(c: Pen,g: Loom,art: Art,zh: boolean) {
  const b = g.boss
  if (!b) return
  const words = copy(zh)
  c.save()
  c.translate(1112,316)
  halo(c,zero,188,'#05091bfa')
  c.shadowColor = '#07061b'
  c.shadowBlur = 6
  sprite(c,art.boss_pivot,{x:0,y:-70},57)
  label(c,ACTS[4][zh?0:1],0,-24,zh?'bold 30px '+DISPLAY:'bold 22px Georgia',PAPER)
  const fill = clamp(b.hp/b.maxHp,0,1)
  const a = {x:-109,y:14}, end = {x:109,y:14}
  line(c,[a,end],'#e3af5b',14)
  line(c,[a,end],'#2d1425',11)
  const ruby = stops(c.createLinearGradient(0,9,0,19),'#ffbe8c #ff435d #9e0733')
  line(c,[a,{x:218*fill-109,y:14}],ruby,9)
  for (let i=0;i<=10;i++) {
    const x = i*21.8-109
    line(c,[{x,y:9},{x,y:i===5?20:13}],'#ffe495',1)
  }
  for (const p of [a,end]) star(c,p,9,GILT)
  label(c,Math.ceil(b.hp)+' / '+b.maxHp,0,42,'bold 17px Georgia',PAPER)
  const phase = b.phase===1 ? words.phaseOne : words.phaseTwo
  label(c,phase,0,81,'bold 19px '+(zh?SERIF:'Georgia'),'#ffb398')
  ornament(c,0,105,100)
  const hint = b.stagger ? words.critical : b.phase===2 ? words.seam
    : b.state==='corridor' ? words.corridor : b.state==='recover' ? words.recovery : words.bossHint
  hint.split('\n').forEach((text,i)=>label(c,text,0,133+22*i,'15px '+SANS,b.stagger?MINT:PAPER))
  c.restore()
}

function hud(c: Pen, g: Loom, art: Art, zh: boolean, t: number) {
  c.save()
  petals(c,g)
  for (let i=0;i<g.wards;i++) {
    const p = {x:248+i*29,y:66}
    halo(c,p,24,'#fdd35bc9')
    ring(c,p,12,GILT,2)
    star(c,p,10)
  }
  const endless = g.mode==='endless'
  const words = copy(zh)
  const title = endless ? words.endless : stageName(g,zh)
  const wave = words.waveLabel+'  '+g.wave+(endless?'':g.act===5?' / 1':' / 2')
  label(c,title,52,115,'bold '+(title.length>21?'19px ':'23px ')+(zh?SERIF:'Georgia'),PAPER,'left')
  label(c,wave,52,147,'16px '+SANS,'#edc587','left')
  label(c,words.score,1224,118,'16px '+SANS,'#edc587','right')
  label(c,String(g.score).padStart(6,'0'),1226,156,'32px Georgia',PAPER,'right')
  const combo = g.resonance.toFixed(1).replace(/\.0$/,'')
  // The clasp leaves the center line for the resonance readout.
  c.fillStyle = '#10172a'
  c.fillRect(560,5,160,21)
  label(c,words.resonance+'  ×'+combo,640,16,'bold 16px '+(zh?SERIF:'Georgia'),PAPER)
  for (const s of [-1,1]) star(c,{x:640+82*s,y:16},5,GILT)
  if (!endless && g.act===1) hint(c,art,g,zh,t)
  rightWing(c,g,art,zh)
  const remaining = g.jam ? 1-g.jam/.45 : 1-(g.thread?.used ?? 0)/g.capacity
  const dash = 1-clamp(g.cooldown/g.dashDelay,0,1)
  c.lineCap = 'round'
  for (const [x,w,value,color] of [[525,174,remaining,g.jam?'#ff4969':'#ffd369'],[776,59,dash,MINT]] as const) {
    line(c,[{x,y:680},{x:x+w,y:680}],'#6f5034',9)
    line(c,[{x,y:680},{x:x+w,y:680}],'#101224',7)
    if (value>0) line(c,[{x,y:680},{x:x+w*value,y:680}],color,4)
    star(c,{x:x+w*value,y:680},5)
  }
  for (let i=0;i<3;i++) {
    const p = {x:866+20*i,y:680}
    ring(c,p,6.5,GILT,1)
    if (i<g.strings.length) {
      halo(c,p,14,'#62ffd38f')
      star(c,p,7,MINT)
    }
  }
  label(c,g.jam?words.snipped:words.silk,506,680,'16px '+SANS,g.jam?'#ff7782':PAPER,'right')
  label(c,words.dash,761,680,'16px '+SANS,PAPER,'right')
  c.restore()
}

export class Screen {
  private still?: HTMLCanvasElement
  private wasTitle?: boolean
  private ink = new Tapestry()
  private c: Pen
  private motes = (() => {
    const rng = randomSeed(139)
    return Array.from({length:121},()=>({x:30+rng()*1220, y:40+rng()*620, size:.6+rng()**3*3}))
  })()

  constructor(readonly canvas: HTMLCanvasElement, private art: Art) {
    this.c = canvas.getContext('2d',{alpha:false})!
  }

  resize() {
    const dpr = clamp(devicePixelRatio * this.canvas.clientWidth/1280,1,2.5)
    this.canvas.width = Math.round(1280*dpr)
    this.canvas.height = Math.round(720*dpr)
    this.c.setTransform(this.canvas.width/1280,0,0,this.canvas.height/720,0,0)
    this.c.imageSmoothingQuality = 'high'
  }

  paint(g: Loom | null, zh: boolean, secs: number, reduced: boolean) {
    const c = this.c
    if (!this.still || this.wasTitle !== !g) {
      this.wasTitle = !g
      this.still = backdrop(this.art,!g)
    }
    c.drawImage(this.still,0,0,1280,720)
    const t = reduced ? 0 : secs
    c.save()
    this.motes.forEach((m,i) => {
      const p = {x: m.x+8*Math.sin(i+t*.36), y:m.y+18*Math.sin(t*.45+i*96)}
      c.globalAlpha = (.62+.34*Math.sin(t*1.3+i*63)) * (g?.52:1)
      if (m.size>2) halo(c,p,12,'#ffbd495e')
      star(c,p,m.size,i%3 ? '#ffda72':'#fff6d1')
    })
    c.restore()
    if (!g) return title(c,this.art,t,zh)
    c.save()
    c.translate(C.x,C.y)
    c.scale(SCALE,SCALE)
    this.ink.draw(c,this.art,g)
    const covered = g.draft.length || g.result
    if (!covered) action(c,this.art,g,zh)
    c.restore()
    if (!covered) hud(c,g,this.art,zh,t)
  }
}
