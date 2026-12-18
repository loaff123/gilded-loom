import type { Loom } from '../game/loom'
import { RELICS, type Relic } from '../game/relics'
import type { Records } from './settings'
import { actNumber, copy, progress } from './i18n'

const el = (id: string) => document.getElementById(id)!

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
  const text = copy(zh)
  const stats: [string, number | string][] = []
  if (best.act || best.campaign) {
    stats.push([text.campaignScore, best.campaign])
    if (best.act) stats.push([text.bestAct, actNumber(best.act, zh)])
    if (best.time) stats.push([text.fastest, elapsed(best.time)])
  }
  if (best.wave || best.endless) {
    stats.push([text.endlessScore, best.endless])
    stats.push([text.bestWave, best.wave])
  }
  el('records').hidden = !stats.length
  rows('records', stats)
}

function draft(g: Loom, zh: boolean) {
  const text = copy(zh)
  const reward = g.mode === 'campaign' ? text.actClear : text.waveClear
  el('draftProgress').textContent = reward.replace('{stage}', progress(g, zh))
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
    effect.textContent = g.relics.includes(id) ? text.repeatRelic : zh ? relic.zhText : relic.enText
    const shortcut = document.createElement('span')
    shortcut.className = 'fillet'
    const key = document.createElement('kbd')
    key.textContent = String(i + 1)
    shortcut.append(key)
    card.replaceChildren(image, name, other, effect, shortcut)
  })
}

function result(g: Loom, zh: boolean) {
  const text = copy(zh)
  const victory = g.result === 'victory'
  el('resultProgress').textContent = victory ? text.complete : progress(g, zh)
  el('resultTitle').textContent = victory ? text.victory : text.defeat
  el('total').textContent = g.score.toLocaleString('en-US')
  rows('runStats', [
    [text.elapsed, elapsed(g.time)],
    [text.kills, g.kills],
    [text.cinches, g.loops],
    [text.plucks, g.plucks],
    [text.converted, g.converted],
  ])
  el('resultRelics').style.setProperty('--medal', Math.min(3.7, 21 / (g.relics.length || 1)) + 'cqw')
  el('resultRelics').replaceChildren(...g.relics.map(id => medallion(id, zh ? RELICS[id].zh : RELICS[id].en)))
  el('continueEndless').hidden = !victory
  el('replay').className = victory ? 'secondary' : 'primary'
  el('replay').querySelector('span')!.textContent = victory ? text.replay : text.retry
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
