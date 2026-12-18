import './styles/game.css'
import { Clock } from './core/clock'
import { length } from './core/geometry'
import { Loom, type Mode } from './game/loom'
import { scene, type Scene } from './game/scenes'
import { AudioEngine, buses } from './audio/engine'
import { RATE, STEMS, synth } from './audio/synthesis'
import { loadArt } from './render/draw'
import { Screen } from './render/screen'
import { Input } from './ui/input'
import { copy, type CopyKey } from './ui/i18n'
import { loadRecords, loadSettings, remember, saveSettings } from './ui/settings'
import { updateOverlays } from './ui/overlays'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = document.querySelector('canvas')!
const menu = el<HTMLDialogElement>('menu')
const settings = loadSettings()
const best = loadRecords()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => motion.matches || settings.reduce
const sound = new AudioEngine(settings)
const input = new Input()
const clock = new Clock()
let view: Screen
let game: Loom | null = null
let staged = false
let last = 0, seconds = 0
let dialog: 'help' | 'settings' = 'settings'
const covered = () => !!(game?.draft.length || game?.result)

function paint() {
  if (game) game.reduced = reduced()
  view.paint(game,settings.zh,seconds,reduced())
}

function ui() {
  const text = copy(settings.zh), other = copy(!settings.zh)
  document.documentElement.lang = settings.zh ? 'zh-CN' : 'en'
  document.title = text.title + ' · ' + other.title
  // CSS handles OS changes directly through its media query. This class
  // represents only the player's override, which also survives reloads.
  document.documentElement.classList.toggle('still',settings.reduce)
  document.querySelectorAll<HTMLElement>('[data-copy]').forEach(e=>{
    e.textContent = text[e.dataset.copy as CopyKey]
  })
  el('home').hidden = !!game
  el('tools').hidden = false
  el('tools').classList.toggle('playing',!!game)
  el('language').lang = settings.zh ? 'en' : 'zh-CN'
  el('language').textContent = other.languageShort
  el('switch').textContent = text.language + ' · ' + other.languageName
  canvas.ariaLabel = text.title
  const pauseLabel = game ? text.pause : text.settings
  const muteLabel = settings.mute ? text.unmute : text.mute
  for (const [id,label] of [['language',other.languageName+' (L)'],['mute',muteLabel+' (M)'],['pause',pauseLabel+' (Esc)']]) {
    el(id).ariaLabel = label
    el(id).title = label
  }
  el('mute').setAttribute('aria-pressed', String(settings.mute))
  el<HTMLInputElement>('muteCheck').checked = settings.mute
  el('help').hidden = dialog !== 'help'
  el('settings').hidden = dialog !== 'settings'
  el('extras').hidden = !game
  el('heading').textContent = dialog === 'help' ? text.guide : pauseLabel
  el('resume').querySelector('span')!.textContent = game ? text.resume : text.back
  updateOverlays(game,settings.zh,best)
  sound.update(menu.open || covered(),!game)
  if (covered()) sound.adapt(false,1,false)
  paint()
}

function preferences() { saveSettings(settings); ui() }
function language() { settings.zh = !settings.zh; preferences() }
function mute() { settings.mute = !settings.mute; preferences() }
function open(which: typeof dialog) {
  if (menu.open || covered()) return
  dialog = which
  ui()
  // A static autofocus attribute is blocked at load inside cross-origin game frames.
  const resume = el('resume')
  resume.autofocus = true
  menu.showModal()
  if (document.activeElement !== resume) resume.focus({preventScroll:true})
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
function start(mode: Mode = 'campaign') {
  enter(new Loom(true,mode,Math.floor(Math.random()*4294967296)))
}
const active = () => !!game && !covered() && !menu.open && !staged

function choose(index: number) {
  if (!game?.draft[index]) return
  game.pick(index)
  input.reset()
  clock.reset()
  last = performance.now()
  ui()
  canvas.focus({preventScroll:true})
}

function bind() {
  el('play').onclick = () => start()
  el('endless').onclick = el('continueEndless').onclick = () => start('endless')
  el('replay').onclick = el('restart').onclick = () => start(game?.mode)
  el('homeButton').onclick = el('exit').onclick = () => enter(null)
  el('choices').onclick = e=>{
    const button = (e.target as Element).closest<HTMLElement>('[data-pick]')
    if (button) choose(Number(button.dataset.pick))
  }
  el('guide').onclick = () => open('help')
  el('pause').onclick = () => open('settings')
  el('language').onclick = el('switch').onclick = language
  el('mute').onclick = mute
  el('muteCheck').onchange = mute
  el('resume').onclick = () => menu.close()
  menu.onclose = () => {
    menu.returnValue = ''
    el('resume').autofocus = false
    last = performance.now()
    sound.update(covered(),!game)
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
  motion.onchange = paint
  input.bind(canvas,active)
  window.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.repeat && ['KeyM','KeyL','KeyP','Escape','Enter'].includes(e.code)) return
    if (e.code === 'KeyM') mute()
    else if (e.code === 'KeyL') language()
    else if (menu.open) {
      if (e.code === 'KeyP' && dialog === 'settings') menu.close()
      return
    } else if (game?.draft.length && /^(Digit|Numpad)[123]$/.test(e.code)) {
      if (!e.repeat) choose(Number(e.code.at(-1))-1)
    } else if (game?.result && e.code==='Escape') enter(null)
    else if (e.code === 'Escape' || e.code === 'KeyP') open('settings')
    else if (e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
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
  if (!staged && !menu.open && !covered()) {
    seconds += elapsed
    if (game) {
      const g = game
      clock.advance(elapsed,()=>g.step(input.poll(!g.freeze || g.reduced)))
      sound.adapt(g.fighting,g.resonance,g.tension)
      sound.frame(g.sounds.splice(0),g.thread ? (g.dashTime ? 325 : length(g.v)) : 0,(g.thread?.used ?? 0)/g.capacity)
      remember(g,best)
      if (covered()) {
        input.reset()
        ui()
        const focus = g.result ? el(g.result==='victory'?'continueEndless':'replay') : el('choices').querySelector('button')
        focus?.focus({preventScroll:true})
      }
    }
    paint()
  }
  requestAnimationFrame(frame)
}

async function mixCheck() {
  const ctx = new OfflineAudioContext(1,RATE*2,RATE)
  const bus = buses(ctx)
  for (const stem of STEMS) bus.stems[stem].gain.value = 1
  for (let i=0;i<15;i++) {
    const pcm = i<3 ? synth(STEMS[i],0) : synth(i%2 ? 'grand' : 'pluck',i%2 ? 6 : 160)
    const node = ctx.createBufferSource()
    node.buffer = ctx.createBuffer(1,pcm.length,RATE)
    node.buffer.copyToChannel(pcm,0)
    node.connect(i < 3 ? bus.stems[STEMS[i]] : bus.sfx)
    node.start(0)
  }
  const samples = (await ctx.startRendering()).getChannelData(0)
  return { peak:samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0),
    rms:Math.sqrt(samples.reduce((a,x)=>a+x*x,0)/samples.length) }
}

function inspect() {
  return structuredClone({ mode:game?.mode??'title', paused:menu.open, staged, best,
    language:settings.zh ? 'zh' : 'en', reduced:reduced(), audio:sound.state, muted:settings.mute,
    game:game && { ...game, reduced:game.reduced, rng:undefined,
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
