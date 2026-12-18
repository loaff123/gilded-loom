import { clamp, polar } from '../core/geometry'
import { RIBBON_SECONDS, type Loom } from '../game/loom'
import { stageName } from '../ui/i18n'
import { DISPLAY, GILT, MINT, PAPER, line, star, stops, type Pen } from './draw'

// An arc of dyed silk just inside the engraved rim. It sits under the entire
// action layer, including aim lines, and recedes when the shuttle moves up.
export function ribbon(c: Pen, g: Loom, zh: boolean) {
  if (!g.banner) return
  const entering = clamp(1-(RIBBON_SECONDS-g.banner)/.26,0,1)
  const leaving = clamp(1-g.banner/.24,0,1)
  const r = 333
  const angle = -Math.PI/2
  const boss = !!g.boss
  c.save()
  c.globalAlpha = (1-entering)*(1-leaving)*clamp((g.p.y+305)/105,.14,1)
  if (!g.reduced) c.rotate(.31*(leaving**3-entering**3))
  c.font = zh ? 'bold 31px '+DISPLAY : 'bold 25px Georgia,serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const letters = [...stageName(g,zh)]
  const widths = letters.map(l=>c.measureText(l).width+(zh ? 2 : .6))
  const total = widths.reduce((a,b)=>a+b,0)
  const half = (total/2+37)/r
  const left = angle-half, right = angle+half

  // A notched end on each side with a pearl and gold fastening.
  const brass = stops(c.createLinearGradient(-160,0,160,0),'#986539 #ffe8a9 #d79c4b #fff0af #a86831')
  const dye = stops(c.createRadialGradient(0,0,r-29,0,0,r+29),boss ?
    '#310e22 #691f32 #411327 #872d35' : '#0c182a #204051 #0e263c #2b5a60')
  c.beginPath()
  c.arc(0,0,r+29,left,right)
  const notch = (a:number) => { const p = polar(a,r); c.lineTo(p.x,p.y) }
  notch(right-.036)
  c.arc(0,0,r-29,right,left,true)
  notch(left+.036)
  c.closePath()
  c.fillStyle = dye
  c.shadowBlur = 8
  c.shadowColor = '#020416'
  c.fill()
  c.shadowBlur = 0
  c.strokeStyle = brass
  c.lineWidth = 2
  c.stroke()
  c.setLineDash([4,4])
  c.lineWidth = 1
  for (const edge of [r+23,r-23]) {
    c.beginPath()
    c.arc(0,0,edge,left+.015,right-.015)
    c.stroke()
  }
  c.setLineDash([])
  for (const s of [-1,1]) {
    const a = angle+s*(half-.069)
    const point = polar(a,r)
    line(c,[polar(a,r-12),polar(a+.017,r),polar(a,r+12),polar(a-.017,r)],GILT,1.4,true)
    star(c,point,6,boss ? PAPER : MINT)
  }
  c.fillStyle = PAPER
  c.shadowColor = '#0a0d1d'
  c.shadowOffsetY = 2
  let x = -total/2
  letters.forEach((letter,i)=>{
    c.save()
    c.rotate((x+widths[i]/2)/r)
    c.fillText(letter,0,-r+1)
    c.restore()
    x += widths[i]
  })
  c.restore()
}
