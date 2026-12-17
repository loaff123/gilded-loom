import type { Controls } from '../game/loom'

const dash = ['Space','ShiftLeft','ShiftRight','KeyK','KeyX']
const directions = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
const weave = ['KeyJ','KeyZ','MouseLeft']

export class Input {
  private held = new Set<string>()
  private pendingDash = false

  key(code: string, down: boolean) {
    if (![...dash,...directions,...weave].includes(code)) return false
    if (down) {
      if (dash.includes(code) && !this.held.has(code)) this.pendingDash = true
      this.held.add(code)
    } else this.held.delete(code)
    return true
  }

  bind(canvas: HTMLCanvasElement, active: () => boolean) {
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if (!active()) return
      canvas.focus({preventScroll:true})
      if (e.button === 0) this.key('MouseLeft',true)
      if (e.button === 2) this.pendingDash = true
    })
    // A second mouse button does not emit another pointerdown during a chord.
    canvas.addEventListener('mousedown',e=>{
      if (!active()) return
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
    const result = { move, weave: !!has(...weave), dash: this.pendingDash }
    if (consumeDash) this.pendingDash = false
    return result
  }

  reset() {
    this.held.clear()
    this.pendingDash = false
  }
}
