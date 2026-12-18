import { add, angle, clamp, distance, mix, mul, polar, sub, unit, zero, type Point } from '../core/geometry'
import { wavePoint, type StringLine } from '../game/thread'
import { RADIUS, type Loom } from '../game/loom'
import { copy } from '../ui/i18n'
import { ribbon } from './ribbon'
import { drawFoes } from './foes'
import { DISPLAY, GILT, MINT, PAPER, TAU, halo, label, line, ring, sprite, star, stops, type Art, type Pen } from './draw'

export function braid(c: Pen, path: Point[], t: number, width = 1) {
  if (path.length < 2) return
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const [w, color] of [[35,'#ff92250a'],[22,'#ffad3019'],[13,'#ffb12343'],[7,'#ff921a'],[5,'#ffda55']] as const)
    line(c,path,color,w*width)
  c.lineCap = 'butt'
  c.setLineDash([2*width,7*width])
  c.lineDashOffset = -t * 18
  line(c,path,'#da6419',5.5*width)
  c.setLineDash([5*width,4*width])
  c.lineDashOffset += 4*width
  line(c,path,'#fffdeb',4.4*width)
  c.setLineDash([])
  line(c,path,'#fff6a4',1.65*width)
  for (let i=2;i<path.length;i+=7) {
    const p = path[i]
    star(c,p,4+2*Math.sin(i+3*t))
  }
  c.restore()
}

function pin(c: Pen, art: Art, p: Point, ready = false, t = 0, magnetic = false) {
  halo(c,p,25,'#ffbe2377')
  ring(c,p,14,'#ffc7588a',1.4)
  if (ready) {
    halo(c,p,65,'#ffe77575')
    const r = magnetic?58:36
    ring(c,p,r,'#fff6dbcc',2)
    c.setLineDash([4,8])
    ring(c,p,(magnetic?86:52)+3*Math.cos(t*6),'#ffefbb9c',2)
    c.setLineDash([])
    for (let i=0;i<6;i++) star(c,add(p,polar(i*TAU/6+t,r)),6)
  }
  sprite(c,art.brass_pin,p,ready?30:23)
}

function string(c: Pen, art: Art, lineData: StringLine, t: number, reduced: boolean) {
  const s = lineData
  const path = Array.from({length:19},(_,i)=>wavePoint(s,i/18))
  c.save()
  c.globalAlpha = clamp(s.life/.4,0,1)
  const g = stops(c.createLinearGradient(s.a.x,s.a.y,s.b.x,s.b.y),'#ffe58f #7ce8c8 #b9ffff #7ce8c8 #ffe58f')
  if (s.vibration < .55 && !reduced) {
    line(c,[s.a,s.b],'#7cf8d057',1.2)
    // Trails show the actual past displacement, including the opposite half-cycle.
    const fade = c.globalAlpha
    for (let i=1; i<=9; i++) {
      const age = s.vibration-i*.017
      if (age < 0) break
      const shadow = { ...s, vibration: age }
      c.globalAlpha = fade*(1-s.vibration/.55)*(.66-i*.035)
      line(c,path.map((_,k)=>wavePoint(shadow,k/18)),i%3?'#58ffe3':'#fff3b5',1.7)
    }
    c.globalAlpha = fade
    for (let i=0;i<52;i++) {
      const p = wavePoint(s,(i*.618)%1)
      const offset = polar(i*13,(17+77*s.vibration)*Math.sin(i*15))
      star(c,add(p,offset), (1-s.vibration/.55)*(i%4+1.7),i%2?MINT:PAPER)
    }
  }
  line(c,path,'#26ffc817',24)
  line(c,path,'#3dffc43d',10)
  line(c,path,g,4.5)
  line(c,path,'#efffff',1.65)
  for (let i=0;i<4;i++) {
    const p = wavePoint(s,(i*.25+t*.15)%1)
    star(c,p,6,'#faffec')
    halo(c,p,15,'#75fff6bb')
  }
  for (const p of [s.a,s.b]) {
    pin(c,art,p)
    ring(c,p,15,MINT,1.3)
    for(let i=0;i<s.charges;i++) star(c,{x:p.x+(i*2-s.charges+1)*5,y:p.y-21},3.3,MINT)
  }
  c.restore()
}

function wash(c: Pen, f: Loom['washes'][number], reduced: boolean) {
  if (f.age >= .21) return
  const t = f.age / .21
  const path = reduced ? f.path : f.path.map(p=>mix(p,f.center,t*t))
  c.save()
  c.globalAlpha = reduced || !f.highlight ? .3*(1-t) : 1
  line(c,[...f.path,f.path[0]],'#ffc4546d',2)
  if (reduced || !f.highlight) {
    line(c,path,GILT,4,true)
    c.restore()
    return
  }
  line(c,path,GILT,2,true)
  const glow = stops(c.createRadialGradient(f.center.x,f.center.y,0,f.center.x,f.center.y,250),
    '#fff3b016 #ffbc3453 #ff82292e')
  c.fillStyle = glow
  c.fill()
  c.save()
  c.clip()
  for (const d of [-1,1]) {
    c.beginPath()
    for (let i=-800;i<=800;i+=12) {
      c.moveTo(i-400*d,-400)
      c.lineTo(i+400*d,400)
    }
    c.lineWidth = 1.5
    c.strokeStyle = '#ffe79e54'
    c.stroke()
  }
  c.restore()
  braid(c,[...path,path[0]],f.age,1.25)
  c.restore()
}

// A small recoil follows the impact normal. The bezel, stats and ribbon
// remain fixed, and the simulation always stays in hoop coordinates.
export function recoil(g: Loom) {
  if (g.reduced) return zero
  const impact = g.bursts.find(f=>f.age<.2 && (f.kind==='hurt' || f.kind==='phase' || f.kind==='grand'))
  if (!impact) return zero
  const t = impact.age/.2
  const hurt = impact.kind==='hurt'
  const axis = hurt ? impact.dir : angle(sub(g.p,impact.p))
  return polar(axis,(hurt ? 5 : 3)*Math.sin(TAU*t)*(1-t)**2)
}

function collectSilk(c: Pen, f: Loom['bursts'][number], shuttle: Point) {
  const t = f.age/.56
  const turn = polar(f.dir+Math.PI/2,48)
  const bead = (u: number) => add(mix(f.p,shuttle,u*u),mul(turn,Math.sin(Math.PI*u)))
  const p = bead(t)
  c.save()
  c.globalAlpha = Math.sin(Math.PI*t)
  line(c,[bead(Math.max(0,t-.1)),bead(Math.max(0,t-.05)),p],MINT,1.6)
  halo(c,p,18,'#93ffe2a9')
  star(c,p,7)
  c.restore()
}

function sparks(c: Pen, f: Loom['bursts'][number], reduced: boolean) {
  const t = f.age/.56, big = f.kind === 'grand' || f.kind==='phase', jade = f.kind === 'pluck' || f.kind==='ward', silk = f.kind === 'silk'
  const color = jade ? MINT : ['hurt','phase','critical'].includes(f.kind) ? '#ff626b' : '#ffd156'
  const count = reduced ? 5 : big ? 76 : silk ? 11 : jade ? 27 : f.kind === 'rim' ? 6 : 18
  c.save()
  c.globalAlpha = (1-t)**1.55 * (reduced ? .53 : 1)
  if (jade || big || f.kind==='shatter') {
    halo(c,f.p,big?163:75,jade?'#6effd97c':'#ffc23251')
    ring(c,f.p,(big?192:97)*Math.sqrt(t),color,1.65)
  }
  for (let i=0;i<count;i++) {
    const a = f.dir + Math.sin(i*94.87) * (silk ? .95 : Math.PI)
    const r = (1-(1-t)**3) * (big?290:jade?140:105) * (.5+.46*Math.sin(i*17)) * (reduced?.4:1)
    const p = add(f.p,polar(a,r))
    const q = add(p,polar(a, (4+i%13)*(1-t)))
    line(c,[p,q],i%3?color:PAPER,i%4===0?3:1.75)
    if (i%4===0) star(c,q,3+i%5,PAPER)
  }
  if (silk) {
    halo(c,f.p,31,'#ffb02bc7')
    star(c,f.p,14)
  }
  c.restore()
}

function shuttle(c: Pen, art: Art, g: Loom, t: number) {
  c.save()
  for (let i=0;i<g.ghosts.length;i+=3) {
    const ghost = g.ghosts[i]
    c.globalAlpha = .82 * (1-ghost.age/.28)
    sprite(c,art.shuttle,ghost.p,64,ghost.angle)
    halo(c,ghost.p,39,'#ffcf53bb')
  }
  c.globalAlpha = 1
  c.translate(g.p.x,g.p.y)
  c.rotate(g.facing)
  halo(c,zero,55,'#ffaf2d73')
  if (g.invulnerable > 0) {
    ring(c,zero,37,'#ffebb689',2)
    star(c,polar(t*4,37),7)
  }
  for (const d of [1,-1]) {
    c.beginPath()
    c.moveTo(-19,0)
    const h = 19*Math.sin(t*7+d)+6*d
    c.bezierCurveTo(-33,h,-46,-h,-68+7*d,4*d)
    c.strokeStyle = d===1 ? '#ffda5dcc' : '#ff944fa6'
    c.lineWidth = d===1?2.5:1.3
    c.stroke()
  }
  c.shadowColor = '#f8aa26'
  c.shadowBlur = 10
  sprite(c,art.shuttle,zero,72)
  c.shadowBlur = 0
  star(c,{x:Math.cos(t*5)*8,y:-4},5,'#ffffff')
  star(c,{x:34,y:0},4.5)
  c.restore()
}

// Peel each strand back along its own stitches. The free end winds into a
// tightening spiral, tangent to the last intact segment.
function sever(c: Pen, cut: Loom['cuts'][number], reduced: boolean) {
  c.save()
  const age = cut.age/.45
  const spring = reduced ? .45 : 1-(1-age)**3
  c.globalAlpha = 1-age*age
  for (const [i,half] of cut.halves.entries()) {
    let p = cut.p, slack = 96*spring
    for (let k=0;k<half.length;k++) {
      const q = half[k], span = distance(p,q)
      if (span<=slack) {
        p = q
        slack -= span
        continue
      }
      const end = mix(p,q,slack/span)
      const tangent = angle(sub(p,q))
      const strand = [...half.slice(k).reverse(),end]
      let tip = end
      for (let j=0;j<32;j++) {
        const u = j/32
        tip = add(tip,polar(tangent+(i?1:-1)*u*8,4.6*(1-u*.78)*spring))
        strand.push(tip)
      }
      braid(c,strand,0,.61)
      star(c,tip,7)
      break
    }
  }
  halo(c,cut.p,45,'#ff264168')
  star(c,cut.p,23*(1-age),'#ff6957')
  c.restore()
}

export function action(c: Pen, art: Art, g: Loom, zh: boolean) {
  const t = g.reduced ? 0 : g.time
  c.save()
  ribbon(c,g,zh)
  const offset = recoil(g)
  c.translate(offset.x,offset.y)
  c.lineJoin = 'round'
  for (const track of g.tracks) {
    c.globalAlpha = .45*(1-track.age/.62)
    line(c,[track.p,add(track.p,polar(track.angle,7))],'#ed9170',2)
  }
  c.globalAlpha = 1
  for (const echo of g.echoes) {
    c.save()
    c.setLineDash([7,5])
    c.lineDashOffset = g.reduced ? 0 : echo.delay*54
    line(c,echo.path,'#b6eafa94',2.5,true)
    c.restore()
  }
  for (const f of g.washes) wash(c,f,g.reduced)
  if (!g.reduced) {
    for (const f of g.bursts) if (f.kind==='silk') collectSilk(c,f,g.p)
  }
  for (const s of [...g.fading,...g.strings]) string(c,art,s,t,g.reduced)
  drawFoes(c,art,g,t,zh)
  for (const cut of g.cuts) sever(c,cut,g.reduced)
  for (const shot of g.bullets) {
    const tail = sub(shot.p,mul(unit(shot.v),24))
    const grad = stops(c.createLinearGradient(tail.x,tail.y,shot.p.x,shot.p.y),'#ce46ff00 #e86bff')
    line(c,[tail,shot.p],grad,5)
    halo(c,shot.p,23,'#ff54ffcb')
    ring(c,shot.p,6.6,'#ff7dfc',2.3)
    star(c,shot.p,7.5,'#fff8ff')
    ring(c,shot.p,2,'#ffffff',3)
  }
  if (g.thread) {
    const thread = g.thread
    const trail = [...thread.path,thread.tip]
    braid(c,trail,t)
    for (let i=2;i<trail.length;i+=3)
      star(c,add(trail[i],polar(12*i+t,7+5*Math.sin(i))),2.2,GILT)
    if (g.has('gilded_barbs')) {
      for (let i=1;i<trail.length;i+=2) star(c,trail[i],8,'#ff8040')
    }
    pin(c,art,thread.path[0],thread.ready,t,thread.magnetic)
  }
  for (const n of g.needles) {
    c.save()
    c.translate(n.p.x,n.p.y)
    c.rotate(angle(n.v))
    const streak = stops(c.createLinearGradient(-86,0,4,0),'#ff901000 #ffb81d88 #fff598')
    line(c,[{x:-86,y:0},zero],streak,6)
    halo(c,zero,27,'#ffdd4ecc')
    c.fillStyle = '#fff9c5'
    line(c,[{x:-46,y:0},{x:-12,y:-2.8},{x:8,y:0},{x:-12,y:2.8}],'#ffaf22',1.25,true)
    c.fill()
    star(c,zero,7,'#ffffff')
    c.restore()
  }
  for (const f of g.bursts) sparks(c,f,g.reduced)
  shuttle(c,art,g,t)
  if (g.jam) {
    halo(c,g.p,45,'#ff16455f')
    ring(c,g.p,32,'#ff637d',2.5)
  }
  for (const f of g.washes) {
    if (!f.caught && !f.converted) continue
    c.save()
    c.shadowBlur = 7
    c.shadowColor = '#1d0d05'
    c.globalAlpha = clamp((1.15-f.age)*2.7,0,1)
    const count = Math.max(f.caught,f.converted)
    const text = f.grand ? copy(zh).brocade+' ×'+count : (f.caught ? String(Math.round(f.damage)) : '')
    const dx = clamp(f.center.x,-235,235)
    const bound = Math.sqrt((RADIUS-50)**2 - dx**2)
    const y = clamp(f.center.y-60-(g.reduced ? 0 : 58*f.age),-bound,bound-33)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = zh?'bold 46px '+DISPLAY:'bold 32px Georgia'
    c.strokeStyle = '#36150bdd'
    c.lineWidth = 5
    c.strokeText(text,dx,y)
    c.fillStyle = stops(c.createLinearGradient(0,y-19,0,y+19),'#ffdf72 #fffce1 #ffd164')
    c.fillText(text,dx,y)
    if (f.converted) {
      const conversion = copy(zh).conversion+'  +'+f.converted
      c.font = 'bold 21px "Microsoft YaHei",serif'
      c.strokeStyle = '#092638ee'
      c.strokeText(conversion,dx,y+39)
      label(c,conversion,dx,y+39,c.font,MINT)
    }
    c.restore()
  }
  if (g.hurt) {
    c.globalAlpha = g.hurt*(g.reduced?.75:1.55)
    const crimson = stops(c.createRadialGradient(0,0,265,0,0,RADIUS),'#ff265500 #fa253d80')
    ring(c,zero,327,crimson,124)
  }
  c.restore()
}
