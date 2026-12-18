import type { Controls } from '../game/loom'
import { RADIUS } from '../game/loom'
import { C, SCALE } from '../render/draw'
import { limit, type Point } from '../core/geometry'

export function cursorPosition(x:number,y:number,rect:Pick<DOMRect,'left'|'top'|'width'|'height'>) {
  return limit({
    x:((x-rect.left)*1280/rect.width-C.x)/SCALE,
    y:((y-rect.top)*720/rect.height-C.y)/SCALE,
  },RADIUS)
}

const dash = ['Space','ShiftLeft','ShiftRight','KeyK','KeyX']
const directions = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
const weave = ['KeyJ','KeyZ','MouseLeft']

export class Input {
  private held = new Set<string>()
  private pendingDash = false
  private cursor?: Point

  key(code: string, down: boolean) {
    if (![...dash,...directions,...weave].includes(code)) return false
    if (down) {
      if (dash.includes(code) && !this.held.has(code)) this.pendingDash = true
      this.held.add(code)
    } else this.held.delete(code)
    return true
  }

  bind(canvas: HTMLCanvasElement, active: () => boolean) {
    const point = (e: MouseEvent) => {
      if (active()) this.cursor = cursorPosition(e.clientX,e.clientY,canvas.getBoundingClientRect())
    }
    canvas.addEventListener('pointermove',point)
    canvas.addEventListener('pointerleave',()=>{ this.cursor = undefined })
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if (!active()) return
      point(e)
      canvas.focus({preventScroll:true})
      if (e.button === 0) this.key('MouseLeft',true)
      if (e.button === 2) this.pendingDash = true
    })
    // A second mouse button does not emit another pointerdown during a chord.
    canvas.addEventListener('mousedown',e=>{
      if (!active()) return
      point(e)
      if (e.button === 2) this.pendingDash = true
      if (e.button === 0) this.key('MouseLeft',true)
    })
    window.addEventListener('mouseup',e=>{ if (e.button === 0) this.key('MouseLeft',false) })
    window.addEventListener('pointerup',e=>{ if (!(e.buttons & 1)) this.key('MouseLeft',false) })
    window.addEventListener('pointercancel',()=>this.reset())
    window.addEventListener('keyup',e=>this.key(e.code,false))
  }

  poll(consumeDash: boolean): Controls {
    const has = (...keys: string[]) => Number(keys.some(k=>this.held.has(k)))
    const move = {x:has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),y:has('KeyS','ArrowDown')-has('KeyW','ArrowUp')}
    const result = { move, weave: !!has(...weave), dash: this.pendingDash, aim:this.cursor }
    if (consumeDash) this.pendingDash = false
    return result
  }

  reset() {
    this.held.clear()
    this.cursor = undefined
    this.pendingDash = false
  }
}
