import './styles/game.css'
import { Clock } from './core/clock'
import { length } from './core/geometry'
import { Loom } from './game/loom'
import { CAPACITY } from './game/thread'
import { scene, type Scene } from './game/scenes'
import { AudioEngine, buses } from './audio/engine'
import { RATE, synth } from './audio/synthesis'
import { loadArt } from './render/draw'
import { Screen } from './render/screen'
import { Input } from './ui/input'
import { loadSettings, saveSettings } from './ui/settings'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = document.querySelector('canvas')!
const menu = el<HTMLDialogElement>('menu')
const settings = loadSettings()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => motion.matches || settings.reduce
const sound = new AudioEngine(settings)
const input = new Input()
const clock = new Clock()
const pick = (zh: string, en: string) => settings.zh ? zh : en
let view: Screen
let game: Loom | null = null
let staged = false
let last = 0, seconds = 0
let dialog: 'help' | 'settings' | 'result' = 'settings'

function paint() {
  if (game) game.reduced = reduced()
  view.paint(game,settings.zh,seconds,reduced())
}

function ui() {
  document.documentElement.lang = pick('zh-CN','en')
  document.documentElement.classList.toggle('still',reduced())
  document.querySelectorAll<HTMLElement>('[data-zh]').forEach(e=>{
    e.textContent = pick(e.dataset.zh!,e.dataset.en!)
  })
  el('home').hidden = !!game
  el('tools').hidden = false
  el('tools').classList.toggle('playing',!!game)
  const language = pick('EN','中')
  el('language').textContent = language
  el('switch').textContent = pick('切换至 English','切换至中文')
  canvas.ariaLabel = pick('金梭织阵','Gilded Loom')
  const pauseLabel = game ? pick('暂停','Pause') : pick('设置','Settings')
  const muteLabel = settings.mute ? pick('取消静音','Unmute') : pick('静音','Mute')
  for (const [id,text] of [['language',pick('English','中文')+' (L)'],['mute',muteLabel+' (M)'],['pause',pauseLabel+' (Esc)']]) {
    el(id).ariaLabel = text
    el(id).title = text
  }
  el('mute').setAttribute('aria-pressed', String(settings.mute))
  el('help').hidden = dialog !== 'help'
  el('settings').hidden = dialog !== 'settings'
  el('extras').hidden = !game
  el('restart').hidden = dialog === 'result'
  el('summary').hidden = dialog !== 'result'
  const clear = game?.result === 'clear'
  el('heading').textContent = dialog === 'result'
    ? (clear ? pick('初针 · 幕终','First Stitch complete') : pick('金线已尽','Out of petals'))
    : dialog === 'help' ? pick('玩法说明','How to play') : pauseLabel
  el('resume').querySelector('span')!.textContent = dialog === 'result'
    ? pick('再织一局','Play again') : game ? pick('继续织阵','Resume') : pick('返回','Back')
  if (game && dialog === 'result')
    el('summary').textContent = pick('得分  ','Score  ')+game.score+'\n'+
      pick('成环 ','Loops  ')+game.loops+'    ·    '+pick('拨弦 ','Plucks  ')+game.plucks+
      '    ·    '+pick('化弹 ','Converted  ')+game.converted
  sound.update(menu.open,!game)
  paint()
}

function preferences() { saveSettings(settings); ui() }
function language() { settings.zh = !settings.zh; preferences() }
function mute() { settings.mute = !settings.mute; preferences() }
function open(which: typeof dialog) {
  if (menu.open) return
  input.reset()
  dialog = which
  ui()
  menu.showModal()
  sound.update(true,!game)
}
function enter(next: Loom | null, freeze = false) {
  staged = freeze
  if (menu.open) menu.close()
  game = next
  seconds = freeze ? 2.45 : 0
  clock.reset()
  input.reset()
  last = performance.now()
  ui()
  if (game) canvas.focus({preventScroll:true})
}
const start = () => enter(new Loom())
const active = () => !!game && !menu.open && !staged

function bind() {
  el('play').onclick = start
  el('guide').onclick = () => open('help')
  el('pause').onclick = () => open('settings')
  el('language').onclick = el('switch').onclick = language
  el('mute').onclick = mute
  el('resume').onclick = () => dialog === 'result' ? start() : menu.close()
  el('restart').onclick = start
  el('exit').onclick = () => enter(null)
  menu.oncancel = e => {
    if (dialog === 'result') { e.preventDefault(); enter(null) }
  }
  menu.onclose = () => {
    menu.returnValue = ''
    last = performance.now()
    sound.update(false,!game)
    if (game) canvas.focus({preventScroll:true})
  }
  for (const id of ['master','music','sfx'] as const) {
    const slider = el<HTMLInputElement>(id)
    slider.value = String(settings[id])
    slider.oninput = () => {
      settings[id] = Number(slider.value)
      saveSettings(settings)
      sound.update()
    }
  }
  const check = el<HTMLInputElement>('reduce')
  check.checked = settings.reduce
  check.onchange = () => { settings.reduce = check.checked; preferences() }
  motion.onchange = ui
  input.bind(canvas,active)
  window.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.repeat && ['KeyM','KeyL','KeyP','Escape','Enter'].includes(e.code)) return
    if (e.code === 'KeyM') mute()
    else if (e.code === 'KeyL') language()
    else if (menu.open) {
      if (e.code === 'KeyP' && dialog === 'settings') menu.close()
      return
    } else if (e.code === 'Escape' || e.code === 'KeyP') open('settings')
    else if (e.code === 'Enter' && !game && !(e.target instanceof HTMLButtonElement)) start()
    else if (!active() || !input.key(e.code,true)) return
    e.preventDefault()
  })
  window.addEventListener('blur',()=>{
    input.reset()
    if (active()) open('settings')
  })
  new ResizeObserver(()=>{ view.resize(); paint() }).observe(canvas)
}

function frame(now: number) {
  const elapsed = Math.max(0,Math.min(.1,(now-last)/1000))
  last = now
  if (!staged && !menu.open) {
    seconds += elapsed
    if (game) {
      const g = game
      clock.advance(elapsed,()=>g.step(input.poll(!g.freeze || g.reduced)))
      sound.frame(g.sounds.splice(0),g.thread ? (g.dashTime ? 325 : length(g.v)) : 0,(g.thread?.used ?? 0)/CAPACITY)
      if (g.result) open('result')
    }
    paint()
  }
  requestAnimationFrame(frame)
}

async function mixCheck() {
  const ctx = new OfflineAudioContext(1,RATE*2,RATE)
  const bus = buses(ctx)
  for (let i=0;i<12;i++) {
    const pcm = synth(i%2 ? 'grand' : 'pluck',i%2 ? 6 : 160)
    const node = ctx.createBufferSource()
    node.buffer = ctx.createBuffer(1,pcm.length,RATE)
    node.buffer.copyToChannel(pcm,0)
    node.connect(i === 0 ? bus.music : bus.sfx)
    node.start(0)
  }
  const samples = (await ctx.startRendering()).getChannelData(0)
  return { peak:samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0),
    rms:Math.sqrt(samples.reduce((a,x)=>a+x*x,0)/samples.length) }
}

function inspect() {
  return structuredClone({ mode:game?'act1':'title', paused:menu.open, staged,
    language:pick('zh','en'), reduced:reduced(), audio:sound.state, muted:settings.mute,
    game:game && { ...game, rng:undefined,
      thread:game.thread && { ...game.thread, ready:game.thread.ready, span:game.thread.span } } })
}

declare global {
  interface Window {
    __GILDED_LOOM_QA__: {
      stage: (name: Scene) => void
      inspect: typeof inspect
      mixCheck: typeof mixCheck
      play: typeof start
    }
  }
}

window.addEventListener('keydown',()=>sound.unlock(),{capture:true})
window.addEventListener('pointerdown',()=>sound.unlock(),{capture:true})
loadArt().then(art=>{
  view = new Screen(canvas,art)
  view.resize()
  bind()
  ui()
  window.__GILDED_LOOM_QA__ = {
    stage: name => enter(scene(name),true),
    inspect, mixCheck, play:start,
  }
  last = performance.now()
  requestAnimationFrame(frame)
})
