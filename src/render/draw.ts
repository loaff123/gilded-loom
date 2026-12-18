import { polar, type Point } from '../core/geometry'

export type Pen = CanvasRenderingContext2D
export const TAU = 2 * Math.PI
export const C = { x: 640, y: 351 }
export const SCALE = .72
export const SERIF = '"Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif'
export const DISPLAY = '"KaiTi","STKaiti","Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif'
export const SANS = '"Noto Sans SC","Microsoft YaHei",system-ui,sans-serif'
export const PAPER = '#fff1bd'
export const GILT = '#e6b460'
export const MINT = '#86ffe0'

export async function loadArt() {
  const names = ['velvet_tile','garden','crest','hoop_clasp','shuttle','brass_pin','burr_beetle',
    'stamp_lotus','stamp_ginkgo','stamp_chrysanthemum','stamp_peony',
    'shear_moth','spool_weaver','thimble_warden','thimble_warden_cracked',
    'boss_blade_left','boss_blade_right','boss_pivot','spool_sentinel'] as const
  const art = {} as Record<typeof names[number], HTMLImageElement>
  await Promise.all(names.map(async name => {
    const img = new Image()
    img.src = import.meta.env.BASE_URL + 'assets/sprites/' + name + '.png'
    await img.decode()
    art[name] = img
  }))
  return art
}
export type Art = Awaited<ReturnType<typeof loadArt>>

export function surface(w: number, h: number, scale = 2) {
  const el = document.createElement('canvas')
  el.width = w * scale
  el.height = h * scale
  const c = el.getContext('2d')!
  c.scale(scale, scale)
  return c
}

export function sprite(c: Pen, img: HTMLImageElement, p: Point, width: number, rotate = 0) {
  const height = width * img.naturalHeight / img.naturalWidth
  c.save()
  c.translate(p.x, p.y)
  c.rotate(rotate)
  c.drawImage(img, -width/2, -height/2, width, height)
  c.restore()
}

export function line(c: Pen, points: Point[], color: string | CanvasGradient, w = 1, loop = false) {
  c.beginPath()
  points.forEach(p => c.lineTo(p.x, p.y))
  if (loop) c.closePath()
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}

export function ring(c: Pen, p: Point, r: number, color: string | CanvasGradient, w = 1) {
  c.beginPath()
  c.arc(p.x, p.y, r, 0, TAU)
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}

export function star(c: Pen, p: Point, r: number, color = PAPER, sides = 4) {
  c.beginPath()
  for (let j = 0; j < 2*sides; j++) {
    const v = polar(j * Math.PI / sides, r * (j % 2 ? .27 : 1))
    c.lineTo(p.x + v.x, p.y + v.y)
  }
  c.fillStyle = color
  c.fill()
}

export function halo(c: Pen, p: Point, r: number, color: string) {
  const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
  glow.addColorStop(0, color)
  glow.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = glow
  c.fillRect(p.x-r, p.y-r, 2*r, 2*r)
}

export function stops(gradient: CanvasGradient, colors: string) {
  const list = colors.split(' ')
  list.forEach((color, i) => gradient.addColorStop(i/(list.length-1), color))
  return gradient
}

export function label(c: Pen, text: string, x: number, y: number, font: string, color: string | CanvasGradient, align: CanvasTextAlign = 'center') {
  c.font = font
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y)
}

export function ornament(c: Pen, x: number, y: number, width: number) {
  c.save()
  c.translate(x,y)
  for (const s of [-1,1]) {
    c.save()
    c.scale(s, 1)
    const ray = stops(c.createLinearGradient(6,0,width,0),'#f6cb78 #ae7537 #ba894300')
    line(c,[{x:6,y:0},{x:width,y:0}],ray,1)
    line(c,[{x:11,y:0},{x:19,y:-3},{x:33,y:0},{x:19,y:3}],GILT,.85,true)
    c.restore()
  }
  star(c,{x:0,y:0},6)
  c.restore()
}
