import { add, angle, clamp, distance, mix, polar, sub, zero, type Point } from '../core/geometry'
import { reach, SHEARS_R, type Boss, type Enemy } from '../game/foes'
import { RADIUS, type Loom } from '../game/loom'
import { GILT, MINT, PAPER, TAU, halo, line, ring, sprite, star, stops, type Art, type Pen } from './draw'

const silver = '#e7f6ff'
const rose = '#ff5469'
const gold = '#ffdc7e'
const pt = (x: number, y: number) => ({ x,y })

function arc(c: Pen, p: Point, r: number, start: number, span: number, color: string, width: number) {
  c.beginPath()
  c.arc(p.x,p.y,r,start,start+span)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function warning(c: Pen, e: Enemy, t: number) {
  c.save()
  const target = e.target
  const path = [e.p,target]
  const progress = 1 - e.timer/.55
  line(c,path,'#ff21242f',14)
  line(c,path,'#f31d46',4.8)
  c.setLineDash([9,9])
  c.lineDashOffset = -t*38
  line(c,path,silver,2.65)
  c.setLineDash([])
  halo(c,target,42,'#ff2448bc')
  ring(c,target,20,'#ff4c67',2)
  arc(c,target,24,-TAU/4,progress*TAU,silver,2.5)
  for (let i=0; i<4; i++) {
    const a = i * TAU/4 + .5
    line(c,[add(target,polar(a,15)),add(target,polar(a,29))],rose,2.4)
  }
  // Tiny silver scissors ride the sightline towards the marked stitch.
  const marker = mix(e.p,target,.36+.42*progress)
  c.translate(marker.x,marker.y)
  c.rotate(e.facing)
  for (const side of [-1,1]) {
    const bow = pt(-10,6*side)
    ring(c,bow,5,'#4d112a',5)
    ring(c,bow,5,gold,2)
    const edge = [pt(-6,4*side),pt(15,-8*side)]
    line(c,edge,'#5a1724',6)
    line(c,edge,silver,3)
  }
  star(c,zero,5)
  c.restore()
}

// Hinge each pair of scissor blades independently around the rivets in the sprite.
// Coordinates are local to the original 160px cutout, with its thorax at (0,0).
const blades = [
  { pivot:pt(24,-11), outline:[[12,-8],[17,-29],[80,-74],[80,-4],[43,0],[24,6],[15,11],[12,4]] },
  { pivot:pt(34,35), outline:[[38,25],[72,30],[77,74],[52,76],[28,50],[31,43],[34,39],[37,33]] },
]
function moth(c: Pen, art: Art, e: Enemy, t: number) {
  const locking = e.state === 'lock', diving = e.state === 'lunge'
  if (diving) {
    const end = add(e.p,polar(e.facing+Math.PI,68))
    const streak = stops(c.createLinearGradient(end.x,end.y,e.p.x,e.p.y),'#ff344800 #f84a66 #f6edff')
    for (const offset of [-12,0,12]) {
      const wing = polar(e.facing+Math.PI/2,offset)
      line(c,[end,add(e.p,wing)],streak,offset===0?4:2)
    }
  }
  halo(c,e.p,43,locking?'#ff2b559d':'#a8bfea59')
  c.save()
  c.translate(e.p.x,e.p.y)
  c.rotate(e.facing+Math.PI/2)
  c.scale(.47,.47)
  const outline = (points: number[][], side: number) => {
    c.moveTo(points[0][0]*side,points[0][1])
    for (const [x,y] of points) c.lineTo(x*side,y)
    c.closePath()
  }
  const flap = locking ? .19 : diving ? -.34 : Math.sin(13*t+e.id)*.18
  for (const side of [-1,1]) for (const {pivot,outline:points} of blades) {
    c.save()
    c.translate(side*pivot.x,pivot.y)
    c.rotate((pivot.y < 0 ? 1 : -1)*side*flap)
    c.translate(-side*pivot.x,-pivot.y)
    c.beginPath()
    outline(points,side)
    c.clip()
    c.drawImage(art.shear_moth,-80,-80)
    c.restore()
  }
  c.beginPath()
  c.rect(-80,-80,160,160)
  for (const side of [-1,1]) for (const blade of blades) outline(blade.outline,side)
  c.clip('evenodd')
  c.drawImage(art.shear_moth,-80,-80)
  c.restore()
  if (e.state === 'stun') {
    for (let i=0; i<3; i++) {
      const a = t*6+i*TAU/3
      star(c,add(e.p,pt(20*Math.cos(a),-32+5*Math.sin(a))),6,gold)
    }
  }
}

function slam(c: Pen, e: Enemy, t: number) {
  const charging = e.state === 'slam'
  const progress = charging ? 1-e.timer/.52 : 1-e.shock/.32
  c.save()
  if (!charging) c.globalAlpha = 1-progress
  const r = charging ? 95 : 42+53*Math.sin(progress*Math.PI/2)
  ring(c,e.p,r,charging?'#ee8432':'#ffbb49',charging?2:6)
  c.fillStyle = charging ? '#f5872317' : '#ffbe441d'
  c.fill()
  c.setLineDash([5,6])
  c.lineDashOffset = -t*17
  ring(c,e.p,r-5,'#ffe983',2)
  c.setLineDash([])
  for (let i=0; i<16; i++) {
    const a = TAU*i/16
    const p = add(e.p,polar(a,r))
    if (i%2 === 0) star(c,p,6)
    line(c,[add(e.p,polar(a,r-14)),p],gold,1.7)
  }
  if (charging) ring(c,e.p,37+progress*57,'#ffd379a9',2)
  c.restore()
}

function body(c: Pen, art: Art, e: Enemy, t: number) {
  switch (e.kind) {
    case 'beetle': {
      halo(c,e.p,35,'#f21c4259')
      const gait = Math.sin(t*17+e.id*8)
      sprite(c,art.burr_beetle,e.p,52+gait*1.4,e.facing+Math.PI/2+.06*gait)
      break
    }
    case 'moth':
      moth(c,art,e,t)
      break
    case 'spool': {
      halo(c,e.p,48,'#cf51ff8f')
      sprite(c,art.spool_weaver,e.p,75,t*.52+e.id*1.38)
      if (e.cooldown < .45) {
        const charge = 1-e.cooldown/.45
        halo(c,e.p,25,'#f78fffce')
        star(c,e.p,5+charge*11,'#fff4fc')
        ring(c,e.p,39-24*charge,'#df8bffc1',1.5)
      }
      break
    }
    case 'warden': {
      if (e.cracked > 0) {
        halo(c,e.p,59,'#ff6825e8')
        arc(c,e.p,39,-TAU/4,e.cracked*TAU/4,'#ffad3d',2.5)
        for (let i=0; i<10; i++) {
          const a = i*TAU/10
          star(c,add(e.p,polar(a,39+4*Math.sin(2*i+t*4))),2+i%3,'#ffd665')
        }
      } else halo(c,e.p,51,'#eb933565')
      const weight = e.state==='slam' ? 1+.1*(1-e.timer/.52) : 1
      sprite(c,e.cracked ? art.thimble_warden_cracked : art.thimble_warden,e.p,80*weight,.05*Math.sin(t*4+e.id))
      break
    }
  }
  if (e.flash) halo(c,e.p,34,'#fff5bcda')
  if (e.hp < e.maxHp) {
    const y = e.p.y - e.r - (e.kind==='warden' ? 22 : 14)
    const a = pt(e.p.x-15,y), b = pt(e.p.x+15,y)
    line(c,[a,b],'#24162b',6)
    line(c,[a,mix(a,b,clamp(e.hp/e.maxHp,0,1))],e.cracked?gold:'#ff9199',3)
  }
}

function corridor(c: Pen, b: Boss, t: number) {
  const d = reach(b.p,b.facing), progress = 1-b.timer/.75
  c.save()
  c.translate(b.p.x,b.p.y)
  c.rotate(b.facing)
  const r = SHEARS_R
  const wash = stops(c.createLinearGradient(0,-r,0,r),'#ff30554e #ff325523 #b60e2515 #ff325523 #ff30554e')
  c.fillStyle = wash
  c.fillRect(0,-r,d,2*r)
  for (const side of [-1,1]) {
    const y = r*side
    const edge = [pt(0,y),pt(d,y)]
    line(c,edge,'#fd132935',15)
    line(c,edge,'#ff365a',5)
    line(c,[pt(0,y-side*5),pt(d,y-side*5)],gold,1.8)
    c.setLineDash([13,10])
    c.lineDashOffset = -t*45
    line(c,edge,PAPER,2.2)
    c.setLineDash([])
    for (let x=40; x<d-10; x+=54) {
      star(c,pt(x,y),5)
      line(c,[pt(x-4,y-side*11),pt(x+5,y-side*5)],gold,2)
    }
    star(c,pt(d,y),9)
  }
  for (let i=1; i<=6; i++) {
    const x = i*64 + t*65%64
    if (x > d-30) continue
    const v = [pt(x-16,-18),pt(x,0),pt(x-16,18)]
    line(c,v,'#ff204354',9)
    line(c,v,'#ff7c75',3)
  }
  const tip = pt(d,0)
  ring(c,tip,21,'#ff4959',2)
  arc(c,tip,25,-TAU/4,progress*TAU,gold,3)
  star(c,tip,12)
  c.restore()
}

function dial(c: Pen, center: Point, r: number, rotation: number, stagger = false) {
  const goldEdge = stagger ? MINT : GILT
  ring(c,center,r,'#a52a3c8c',6)
  ring(c,center,r,goldEdge,1.3)
  ring(c,center,r-7,'#fdb45694',1)
  for (let i=0; i<32; i++) {
    const a = rotation+i*TAU/32
    const q = add(center,polar(a,r))
    if (i%4===0) star(c,q,5,goldEdge)
    else line(c,[add(center,polar(a,r-3)),q],goldEdge,1.2)
  }
}

function assembled(c: Pen, art: Art, b: Boss, t: number) {
  if (b.state==='corridor') corridor(c,b,t)
  if (b.state==='charge') {
    for (const side of [-1,1]) {
      const p = add(b.p,polar(b.facing+TAU/4,side*35))
      const tail = add(p,polar(b.facing+Math.PI,138))
      const glow = stops(c.createLinearGradient(tail.x,tail.y,p.x,p.y),'#d41c3b00 #ff4d556e #fff2b8')
      line(c,[tail,p],glow,8)
    }
  }
  if (b.sentinels.length) {
    c.save()
    c.setLineDash([3,8])
    ring(c,b.p,distance(b.p,b.sentinels[0]),'#e89bfc9c',1.7)
    c.restore()
    for (const p of b.sentinels) {
      halo(c,p,42,'#ce6cfe96')
      ring(c,p,26,'#ebc48477',1.5)
      sprite(c,art.spool_sentinel,p,58,.38*Math.sin(t*2+angle(p)))
      star(c,p,4,'#fff6ff')
    }
  }
  const open = b.state==='corridor' ? .41+.41*(1-b.timer/.75)
    : b.state==='charge' ? -.14
    : b.state==='recover' ? -.14+.6*(1-b.timer/1.1)
    : .46 + .06*Math.cos(t*2.6)
  halo(c,b.p,115,'#f3143bb3')
  dial(c,b.p,SHEARS_R,t*.23)
  sprite(c,art.boss_blade_left,b.p,150,b.facing-open+3*Math.PI/4)
  sprite(c,art.boss_blade_right,b.p,150,b.facing+open+Math.PI/4)
  sprite(c,art.boss_pivot,b.p,82,t*.6)
  if (b.state==='corridor') {
    for (const side of [-1,1]) {
      const tip = add(b.p,polar(b.facing+side*open,97))
      halo(c,tip,32,'#ffc459ba')
      star(c,tip,10,silver)
    }
  }
}

function tether(c: Pen, start: Point, end: Point, t: number, stagger: boolean) {
  const normal = angle(sub(end,start))+TAU/4
  const edge = stagger ? MINT : rose
  line(c,[start,end],stagger?'#56f2cf38':'#ff224738',21)
  line(c,[start,end],stagger?'#56f2cf80':'#ff2247ba',8)
  for (const side of [-1,1]) {
    const strand: Point[] = []
    for (let j=0; j<=24; j++) {
      const u = j/24
      const h = side*Math.sin(u*Math.PI)*(5+5*Math.sin(j*52.41+t*15+side))
      const p = add(mix(start,end,u),polar(normal,h))
      strand.push(p)
      if (j%6 === 0) star(c,p,4,PAPER)
    }
    line(c,strand,edge,2)
  }
  line(c,[start,end],'#ffe4ba',2.4)
}

function splitShears(c: Pen, art: Art, b: Boss, t: number) {
  const stagger = b.stagger > 0
  if (b.transition) {
    const progress = 1-b.transition/.85
    c.save()
    c.globalAlpha = 1-progress
    for (const r of [160,206,216]) ring(c,b.p,42+r*progress,r===206?rose:gold,2.2)
    for (let i=0; i<36; i++) {
      const a = i*TAU/36 + t*.14
      const r = 65+progress*(160+i%4*28)
      star(c,add(b.p,polar(a,r)),i%3+5,i%2===0?gold:silver)
    }
    c.restore()
  }
  for (const [i,p] of b.blades.entries()) {
    const a = b.spin + i*Math.PI
    halo(c,p,87,'#ff1f437f')
    arc(c,p,58,a+.35,2.6,'#ff365c8f',5)
    arc(c,p,63,a+.6,2.15,gold,1.55)
    tether(c,b.p,p,t,stagger)
    const swing = .96+.25*Math.cos(t*2.7)
    sprite(c,i===0 ? art.boss_blade_right : art.boss_blade_left,p,141,
      a+swing+(i===0 ? Math.PI/4 : 3*Math.PI/4))
    star(c,add(p,polar(a+swing,90)),7,silver)
  }
  halo(c,b.p,81,stagger?'#49ffd3a1':'#ff224ec9')
  dial(c,b.p,48,-t*.32,stagger)
  sprite(c,art.boss_pivot,b.p,100,t*.76)
  halo(c,b.p,21,'#ff4f4773')
  star(c,add(b.p,pt(-6,-6)),6+2*Math.cos(t*4),PAPER)
}

export function drawFoes(c: Pen, art: Art, g: Loom, t: number, _zh: boolean) {
  c.save()
  c.lineCap = 'round'
  c.beginPath()
  c.arc(0,0,RADIUS,0,TAU)
  c.clip()
  for (const e of g.enemies) {
    if (e.state==='slam' || e.shock) slam(c,e,t)
    if (e.state==='lock') warning(c,e,t)
  }
  if (g.boss) {
    if (g.boss.phase === 1) assembled(c,art,g.boss,t)
    else splitShears(c,art,g.boss,t)
    if (g.boss.flash) halo(c,g.boss.p,54,'#fffae3c7')
  }
  for (const e of g.enemies) body(c,art,e,t)
  c.restore()
}
