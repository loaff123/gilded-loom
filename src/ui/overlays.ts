import type { Loom } from '../game/loom'
import { RELICS, type Relic } from '../game/relics'
import type { Records } from './settings'

const el = (id: string) => document.getElementById(id)!
const numeral = ['I', 'II', 'III', 'IV', 'V']

function elapsed(seconds: number) {
  const digits = (n: number) => Math.floor(n).toString().padStart(2, '0')
  return digits(seconds / 60) + ':' + digits(seconds % 60)
}

function medallion(id: Relic, alt = '') {
  const img = new Image()
  img.src = import.meta.env.BASE_URL + 'assets/sprites/relic_' + id + '.png'
  img.alt = alt
  img.draggable = false
  return img
}

function rows(panel: string, stats: [string, number | string][]) {
  const list = el(panel).querySelector('dl')!
  list.replaceChildren()
  for (const [name, value] of stats) {
    const key = document.createElement('dt')
    const stat = document.createElement('dd')
    key.textContent = name
    stat.textContent = typeof value === 'number' ? value.toLocaleString('en-US') : value
    list.append(key, stat)
  }
}

function records(best: Records, zh: boolean) {
  const stats: [string, number | string][] = []
  if (best.act || best.campaign) {
    stats.push([zh ? '五幕得分' : 'Campaign', best.campaign])
    if (best.act) stats.push([zh ? '最高幕次' : 'Best act', numeral[best.act - 1]])
    if (best.time) stats.push([zh ? '最快通关' : 'Fastest', elapsed(best.time)])
  }
  if (best.wave || best.endless) {
    stats.push([zh ? '无尽得分' : 'Endless', best.endless])
    stats.push([zh ? '最高波次' : 'Best wave', best.wave])
  }
  el('records').hidden = !stats.length
  rows('records', stats)
}

function progress(g: Loom, zh: boolean) {
  if (g.mode === 'endless') return zh ? '第 ' + g.wave + ' 波' : 'Wave ' + g.wave
  return zh ? '第' + '一二三四五'[g.act - 1] + '幕' : 'Act ' + numeral[g.act - 1]
}

function draft(g: Loom, zh: boolean) {
  const reward = g.mode === 'campaign' ? (zh ? '完成 · 回复两瓣' : ' clear · Heal 2 petals')
    : (zh ? '完成' : ' clear')
  el('draftProgress').textContent = progress(g, zh) + reward
  const cards = el('choices').querySelectorAll('button')
  g.draft.forEach((id, i) => {
    const relic = RELICS[id]
    const card = cards[i]
    const image = document.createElement('span')
    image.className = 'emblem'
    image.append(medallion(id))
    const name = document.createElement('strong')
    const other = document.createElement('small')
    name.textContent = zh ? relic.zh : relic.en
    other.lang = zh ? 'en' : 'zh-CN'
    other.textContent = zh ? relic.en : relic.zh
    const effect = document.createElement('span')
    effect.className = 'effect'
    effect.textContent = zh ? relic.zhText : relic.enText
    if (g.relics.includes(id)) {
      effect.textContent = zh
        ? '已有此物。得 500 分并回复一瓣。满血时改得护盾，最多两层。'
        : 'Owned. Gain 500 points and heal 1 petal, or gain a ward at full life (max 2).'
    }
    const shortcut = document.createElement('span')
    shortcut.className = 'fillet'
    const key = document.createElement('kbd')
    key.textContent = String(i + 1)
    shortcut.append(key)
    card.replaceChildren(image, name, other, effect, shortcut)
  })
}

function result(g: Loom, zh: boolean) {
  const victory = g.result === 'victory'
  el('resultProgress').textContent = victory
    ? (zh ? '五幕通关' : 'Campaign complete') : progress(g, zh)
  el('resultTitle').textContent = victory
    ? (zh ? '锦绣天成' : 'Victory') : (zh ? '金线已尽' : 'Out of petals')
  el('total').textContent = g.score.toLocaleString('en-US')
  rows('runStats', [
    [zh ? '用时' : 'Time', elapsed(g.time)],
    [zh ? '击败' : 'Defeated', g.kills],
    [zh ? '收针' : 'Cinches', g.loops],
    [zh ? '拨弦' : 'Plucks', g.plucks],
    [zh ? '化弹' : 'Converted', g.converted],
  ])
  el('resultRelics').style.setProperty('--medal', Math.min(3.7, 21 / (g.relics.length || 1)) + 'cqw')
  el('resultRelics').replaceChildren(...g.relics.map(id => medallion(id, zh ? RELICS[id].zh : RELICS[id].en)))
  el('continueEndless').hidden = !victory
  el('replay').className = victory ? 'secondary' : 'primary'
  el('replay').querySelector('span')!.textContent = victory
    ? (zh ? '重玩五幕' : 'Replay campaign') : (zh ? '再织一局' : 'Try again')
}

function relicStrip(relics: Relic[], zh: boolean) {
  const tooltip = el('tooltip')
  const buttons = el('medals')
  const key = String(zh) + relics.join(',')
  if (buttons.dataset.contents === key) return
  buttons.dataset.contents = key
  const focused = document.activeElement
  const previous = focused ? [...buttons.children].indexOf(focused) : -1
  tooltip.hidden = true
  buttons.replaceChildren(...relics.map(id => {
    const relic = RELICS[id]
    const name = zh ? relic.zh : relic.en
    const description = zh ? relic.zhText : relic.enText
    const button = document.createElement('button')
    button.append(medallion(id, name))
    button.ariaDescription = description
    function show() {
      tooltip.querySelector('strong')!.textContent = name
      tooltip.querySelector('span')!.textContent = description
      tooltip.hidden = false
    }
    button.onfocus = button.onmouseenter = button.onclick = show
    button.onblur = button.onmouseleave = () => { tooltip.hidden = true }
    return button
  }))
  if (previous >= 0) buttons.querySelectorAll('button')[previous]?.focus({preventScroll:true})
}

export function updateOverlays(g: Loom | null, zh: boolean, best: Records) {
  const picking = !!g?.draft.length
  const ended = !!g?.result
  el('draft').hidden = !picking
  el('result').hidden = !ended
  el('pause').hidden = picking || ended
  el('records').hidden = true
  el('relics').hidden = !g?.relics.length || picking || ended
  if (!g) records(best, zh)
  else if (picking) draft(g, zh)
  else if (ended) result(g, zh)
  else relicStrip(g.relics, zh)
}
