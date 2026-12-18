import { describe, expect, it } from 'vitest'
import markup from '../index.html?raw'
import { RELICS } from '../src/game/relics'
import { ACTS } from '../src/game/waves'
import { copy, progress, stageName, type CopyKey } from '../src/ui/i18n'

const zh = copy(true)
const en = copy(false)
const han = /\p{Script=Han}/u
const placeholders = (value: string) => value.match(/\{[^}]+\}/g)?.sort() ?? []

function translated(key: string, chinese: string, english: string) {
  expect(chinese, key).toMatch(han)
  expect(english, key).toMatch(/[a-z]/i)
  expect(english, key).not.toMatch(han)
  expect(chinese.trim(), key).not.toBe(english.trim())
  expect(placeholders(chinese), key).toEqual(placeholders(english))
}

describe('Simplified Chinese and English UI parity', () => {
  it('pairs every menu, hint, HUD label, callout, boss phase and result message', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(zh) as CopyKey[]) translated(key, zh[key], en[key])
    expect([zh.phaseOne, zh.phaseTwo]).toEqual(['壹 · 御剪裁锦', '贰 · 断丝狂潮'])
    expect([en.phaseOne, en.phaseTwo]).toEqual(['I · Royal Pattern', 'II · Unraveling Frenzy'])
    expect([zh.retry, en.retry, zh.home, en.home]).toEqual(['再织一局', 'Try again', '返回标题', 'Title screen'])
  })

  it('resolves every static label in index.html, including the pause dialog and help', () => {
    const keys = Array.from(markup.matchAll(/data-copy="([^"]*)"/g), m => m[1] as CopyKey)
    expect(keys).toEqual(expect.arrayContaining([
      'title','play','endless','guide','records','relics','choose','draftHint','score','continueEndless','home',
      'movement','weaving','plucking','master','music','effects','mute','reduce','restart',
    ]))
    for (const key of keys) translated(key, zh[key], en[key])
    expect(markup).toContain('<title>' + zh.title + ' · ' + en.title + '</title>')
    const body = markup.slice(markup.indexOf('<body>'))
    expect(body.replace(/<[^>]*>/g, '').trim()).toBe('')
    expect(body).not.toMatch(/\b(?:aria-label|title|alt)="[^"]+"/)
  })

  it('keeps canvas and DOM copy in the tested catalogs', () => {
    const files = import.meta.glob<string>([
      '../src/main.ts', '../src/render/*.ts', '../src/ui/*.ts', '!../src/ui/i18n.ts',
    ], { eager:true, query:'?raw', import:'default' })
    expect(Object.keys(files)).toContain('../src/render/screen.ts')
    for (const [name, source] of Object.entries(files)) {
      expect(source, name).not.toMatch(han)
      expect(source, name).not.toMatch(/(?:textContent\s*=|fillText\(|strokeText\(|label\(c,)\s*['"][a-zA-Z]/)
    }
  })

  it('names every act, the final boss, Endless milestones and draft rewards', () => {
    expect(ACTS).toHaveLength(5)
    ACTS.forEach(([cn, english], i) => {
      const g = { mode:'campaign' as const, act:i+1, wave:1 }
      translated('Act ' + g.act, cn, english)
      expect(stageName(g,true)).toBe('第' + '一二三四五'[i] + '幕 · ' + cn)
      expect(stageName(g,false)).toBe('Act ' + ['I','II','III','IV','V'][i] + ' · ' + english)
    })
    const endless = { mode:'endless' as const, act:1, wave:5 }
    expect(stageName(endless,true)).toBe('无尽织梦 · 第 5 波')
    expect(stageName(endless,false)).toBe('Endless Loom · Wave 5')
    for (const chinese of [true, false]) {
      const text = copy(chinese)
      expect(text.waveClear.replace('{stage}', progress(endless,chinese))).toBe(chinese?'第 5 波完成':'Wave 5 clear')
      const clear = text.actClear.replace('{stage}', progress({...endless, mode:'campaign'},chinese))
      expect(clear).toBe(chinese?'第一幕完成 · 回复两瓣':'Act I clear · Heal 2 petals')
    }
  })

  it('checks all nine medallions, descriptions and numerical effects for both draft and tooltip', () => {
    expect(Object.keys(RELICS)).toHaveLength(9)
    const numbers = (value: string) => value.replaceAll('两', '2').match(/\d+(?:\.\d+)?%?/g)
    for (const [id, relic] of Object.entries(RELICS)) {
      translated(id, relic.zh, relic.en)
      translated(id, relic.zhText, relic.enText)
      expect(numbers(relic.zhText), id).toEqual(numbers(relic.enText))
    }
  })
})
