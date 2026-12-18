import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root,'dist')
const dir = resolve(root,'qa/screenshots')
const temp = resolve(root,'qa/tmp')
const gallery = resolve(root,'docs/screenshots')
const showcase = {
  zh_title:'01_title.png', zh_cinch:'02_cinch_tapestry.png', en_pluck:'03_pluck_wave.png',
  zh_combat_snip_spool:'04_combat_enemies.png', en_relic_draft:'05_relic_draft.png',
  en_boss_phase2:'06_boss_battle.png',
}
const saved = new Set()
let checks = 0
const css = await readFile(resolve(root,'src/styles/game.css'),'utf8')
assert.ok(css.includes('100dvw') && css.includes('100dvh'))
const sizes = [...css.matchAll(/clamp\(([\d.]+)px,[^,]+,\s*([\d.]+)px\)/g)]
assert.ok(sizes.length && sizes.length===css.split('clamp(').length-1)
for (const [rule,min,max] of sizes) assert.ok(Number(max)<=2.5*Number(min),rule)
console.log('Verified viewport units and',sizes.length,'fluid size limits')
await readFile(resolve(dist,'index.html'))
await mkdir(gallery,{recursive:true})
await mkdir(dir,{recursive:true})
await mkdir(temp,{recursive:true})
process.env.TEMP = process.env.TMP = process.env.TMPDIR = temp
const {server,base} = await serve(dist,'/games/gilded-loom/')
const errors = []
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,
    args:['--disable-background-networking','--disable-extensions','--disable-sync'],
  })
  const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,locale:'zh-CN',reducedMotion:'no-preference'})
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push('Page: '+e.message))
  page.on('console',e=>{ if (e.type()==='error') errors.push('Console: '+e.text()) })
  page.on('requestfailed',r=>errors.push('Request: '+r.url()))
  page.on('response',r=>{ if (!r.ok()) errors.push(r.status()+' '+r.url()) })
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
  const state = () => page.evaluate(()=>window.__GILDED_LOOM_QA__.inspect())
  // Finish finite UI transitions before recording stills. Canvas time is
  // frozen separately by the scene harness, without forcing Reduced Motion.
  const capture = async path => {
    await page.evaluate(async ()=> {
      await document.fonts.ready
      await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})))
    })
    const png = await page.screenshot({path})
    const {width,height} = page.viewportSize()
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
    return png
  }
  const stage = name => page.evaluate(async name=>{
    window.__GILDED_LOOM_QA__.stage(name)
    await Promise.all(Array.from(document.images,img=>img.decode()))
    await document.fonts.ready
  },name)
  const layout = async () => {
    const problems = await page.evaluate(()=>{
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight)
        issues.push('document overflow')
      const arena = document.querySelector('canvas').getBoundingClientRect()
      for (const el of document.querySelectorAll('canvas,button,dialog:modal,dialog:modal p,dialog:modal label,aside,.inlay,.choice strong,.choice small,.effect,#tooltip,header,#resultRelics,dt,dd')) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (r.left<-.5 || r.top<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
            el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
          issues.push([el.id||el.tagName,r.toJSON(),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
        if (['relics','tooltip','records','runStats'].includes(el.id) && r.right>arena.left+arena.width*.25)
          issues.push(el.id+' enters the hoop')
        if (el.id==='runActions' && r.left<arena.left+arena.width*.75)
          issues.push('run actions enter the hoop')
        if (el.classList.contains('choice')) {
          const parts = [...el.children].map(part=>part.getBoundingClientRect())
          if (parts.some((part,i)=>i && part.top<parts[i-1].bottom-.5)) issues.push('overlapping card contents')
        }
      }
      return issues
    })
    assert.deepEqual(problems,[])
  }
  await page.goto(base)
  await page.waitForFunction(()=>!!window.__GILDED_LOOM_QA__)
  assert.equal((await state()).language,'zh')
  assert.equal((await state()).audio,'locked')
  const mix = await page.evaluate(()=>window.__GILDED_LOOM_QA__.mixCheck())
  assert.ok(mix.peak<=.95 && mix.rms>.002 && Number.isFinite(mix.rms))
  console.log('OfflineAudioContext, 12 simultaneous effects + 3 stems',mix)
  const scenes = ['combat_snip_spool','snip','shatter','relic_draft','boss_phase1','boss_phase2','victory']
  for (const [width,height] of [[1280,720],[960,600]]) {
    await page.setViewportSize({width,height})
    for (const language of ['zh','en']) {
      if ((await state()).language!==language) await page.keyboard.press('l')
      const deck = new Set()
      for (const name of ['title','weaving','cinch','pluck',...scenes,'endless','defeat','draft_silk','draft_harp','draft_repeat','ribbon','ribbon_boss','ribbon_endless']) {
        await page.mouse.move(2,2)
        await stage(name)
        await layout()
        const {game} = await state()
        if (name.startsWith('ribbon')) {
          assert.ok(Math.abs(game.banner-.95)<1e-6)
          assert.equal(!!game.boss,name!=='ribbon')
          if (name==='ribbon_endless') assert.equal(game.wave,5)
        }
        if (name==='defeat') {
          assert.equal(game.result,'defeat')
          assert.ok(game.stamps.length>0 && game.stamps.every(m=>m.motif!=='peony'))
          assert.equal(await page.locator('#resultRelics img:visible').count(),game.relics.length)
          assert.equal(await page.innerText('#replay.primary'),language==='zh'?'再织一局':'Try again')
          assert.equal(await page.innerText('#homeButton'),language==='zh'?'返回标题':'Title screen')
          assert.equal(await page.locator('#runStats dd:visible').count(),5)
        }
        if (name==='weaving') assert.ok(game.thread.used>700 && game.strings.length===1)
        if (name==='cinch') assert.ok(game.stamps.length===3 && game.washes[0].age<.21 && game.converted===5)
        if (name==='pluck') assert.ok(game.plucks===1 && game.needles.length===5 && game.strings[0].vibration<.55)
        if (name==='combat_snip_spool') {
          assert.ok(game.enemies.some(e=>e.state==='lock') && game.enemies.some(e=>e.cracked>0))
          assert.ok(game.enemies.some(e=>e.kind==='warden'&&!e.cracked) && game.bullets.length===4)
        }
        if (name==='snip') assert.ok(game.jam>0 && !game.thread && game.cuts[0].halves.length===2)
        if (name==='shatter') {
          assert.ok(game.washes.some(f=>f.converted===4 && f.age<.21),'four curved shots caught during wash')
          assert.ok(game.bursts.some(s=>s.kind==='shatter') && game.enemies.some(e=>e.cracked>3))
        }
        if (game?.draft.length) {
          assert.equal(await page.locator('.choice:visible img').count(),3)
          for (const id of game.draft) deck.add(id)
        }
        if (name.startsWith('boss_')) {
          assert.equal(game.boss.phase,Number(name.at(-1)))
          assert.equal(game.boss.maxHp,1200)
          assert.equal(game.boss.hp<=600,game.boss.phase===2)
          assert.equal(await page.locator('#medals button:visible').count(),4)
          if (game.boss.phase===1) assert.ok(game.boss.state==='corridor' && game.boss.sentinels.length===3)
          else assert.notDeepEqual(game.boss.blades[0],game.boss.blades[1])
        }
        if (name==='victory') {
          assert.equal(game.result,'victory')
          const flower = game.stamps.at(-1)
          assert.deepEqual(flower,{motif:'peony',p:{x:0,y:28},r:246,rotation:0})
          const clearance = await page.evaluate(({p,r})=>{
            const rect = document.querySelector('canvas').getBoundingClientRect()
            const title = document.querySelector('#resultTitle').getBoundingClientRect()
            // The arena center and scale in the 1280 × 720 canvas.
            const top = rect.top + (351 + .72*(p.y-r))*rect.height/720
            const scrim = getComputedStyle(document.querySelector('#result'),'::before').backgroundImage
            return {gap:top-title.bottom, scrim:scrim.includes('radial-gradient')}
          },flower)
          assert.ok(clearance.scrim && clearance.gap>=4,'Victory title clearance '+JSON.stringify(clearance))
          console.log('Victory title gap',width,language,clearance.gap.toFixed(2)+' px')
        }
        if (name==='endless') assert.equal(await page.locator('#medals button:visible').count(),9)
        const standard = width===1280 && language==='zh' && scenes.includes(name)
        const english = width===1280 && language==='en' && ['relic_draft','boss_phase2'].includes(name)
        const compact = width===960 && language==='zh' && name==='victory'
        const evidence = standard || english || compact
        const suffix = english ? '_en' : compact ? '_960' : ''
        const file = evidence ? 'm2_'+name+suffix+'.png' : [width,language,name].join('_')+'.png'
        const png = await capture(resolve(evidence ? dir : temp,file))
        const selected = showcase[language+'_'+name]
        if (width===1280 && selected) {
          await writeFile(resolve(gallery,selected),png)
          saved.add(selected)
        }
        if (width===1280 && language==='zh' && ['defeat','ribbon','ribbon_boss','ribbon_endless'].includes(name))
          await writeFile(resolve(dir,'m3_'+name+'.png'),png)
        if (width===960 && language==='zh' && name==='title')
          await writeFile(resolve(dir,'m3_title_960.png'),png)
        checks++
        if (name==='endless' || name==='boss_phase1') {
          await page.locator('#medals button').last().hover()
          assert.ok(await page.isVisible('#tooltip'))
          await layout()
        }
        if (name==='relic_draft') {
          if (language==='zh') await page.keyboard.press('2')
          else await page.click('[data-pick="1"] img')
          const next = (await state()).game
          assert.equal(next.relics.at(-1),game.draft[1])
          assert.equal(next.act,5)
          assert.equal(next.boss.hp,1200)
        }
        if (name==='title') {
          await page.click('#guide')
          await layout()
          await page.keyboard.press('Escape')
          await page.waitForSelector('dialog',{state:'hidden'})
        }
      }
      assert.equal(deck.size,9)
      await stage('boss_phase2')
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog:modal')
      await layout()
      assert.equal(await page.locator('dialog[open]:modal:not([role]):not([aria-modal]) > h1#heading').count(),1)
      assert.deepEqual(await page.locator('#menu').evaluate(el=>{
        const dialog = getComputedStyle(el), backdrop = getComputedStyle(el,'::backdrop')
        return [dialog.display,dialog.overscrollBehavior,backdrop.overscrollBehavior,backdrop.overflow,
          el.returnValue,document.activeElement.id,document.activeElement.autofocus]
      }),['grid','contain','contain','hidden','','resume',true])
      assert.ok(await page.evaluate(()=>{
        const s = getComputedStyle(document.querySelector('#resume'))
        return s.clipPath==='none' && s.outlineStyle!=='none' && parseFloat(s.outlineWidth)>=2
      }),'visible unclipped focus')
      if (width===1280 && language==='zh') await capture(resolve(dir,'m3_pause_dialog.png'))
      await page.locator('#menu').evaluate(el=>{ el.returnValue='reset-on-close' })
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog',{state:'hidden'})
      await page.waitForFunction(()=>document.querySelector('#menu').returnValue==='')
      console.log('Layout + scene assertions passed',width,height,language)
    }
  }

  assert.deepEqual(saved,new Set(Object.values(showcase)))
  // Exercise the actual bindings outside staging, including gesture unlock and pause.
  assert.deepEqual((await state()).best,{campaign:0,act:0,time:0,endless:0,wave:0})
  await stage('victory')
  await page.click('#continueEndless')
  assert.equal((await state()).mode,'endless')
  await stage('title')
  await page.click('#endless')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().best.wave===1)
  await page.mouse.click(600,360,{button:'right'})
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.dashId===1)
  const direction = (await state()).game.dashDirection
  assert.ok(direction.x>.98 && Math.abs(direction.y)<.1,'stationary RMB aims right on letterboxed canvas')
  await stage('title')
  await page.click('#play')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().audio==='running')
  assert.equal((await state()).staged,false)
  await page.keyboard.down('j')
  await page.keyboard.down('d')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.thread?.used>=110)
  assert.ok((await state()).game.thread.span>=90)
  await page.keyboard.up('j')
  await page.keyboard.up('d')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.strings.length===1)
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.dashId===1)
  await page.keyboard.press('p')
  const before = await state()
  assert.ok(before.paused)
  await page.keyboard.press('l')
  await page.keyboard.press('m')
  const after = await state()
  assert.equal(after.game.time,before.game.time)
  assert.notEqual(after.language,before.language)
  assert.notEqual(after.muted,before.muted)
  await page.click('#resume')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.reduced)
  assert.equal(await page.locator('#pause').evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
  await page.mouse.move(420,290)
  await page.mouse.down()
  await page.waitForFunction(()=>!!window.__GILDED_LOOM_QA__.inspect().game.thread)
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await page.click('#restart')
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().game.time>.05)
  assert.equal((await state()).game.hp,5)
  await page.keyboard.press('Escape')
  await page.click('#exit')
  assert.equal((await state()).mode,'title')
  await page.reload()
  await page.waitForFunction(()=>!!window.__GILDED_LOOM_QA__)
  assert.equal((await state()).muted,after.muted)
  assert.equal((await state()).language,after.language)
  assert.equal((await state()).best.wave,1)
  assert.equal((await state()).best.act,1)
  assert.ok(await page.isVisible('#records'))
  await layout()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForFunction(()=>!window.__GILDED_LOOM_QA__.inspect().reduced &&
    getComputedStyle(document.querySelector('#pause')).transitionDuration!=='0s')
  await page.keyboard.press('Escape')
  await page.check('#reduce')
  assert.ok((await state()).reduced)
  assert.ok(await page.evaluate(()=>document.documentElement.classList.contains('still') &&
    getComputedStyle(document.querySelector('#resume')).transitionDuration==='0s'))
  await page.uncheck('#muteCheck')
  assert.equal((await state()).muted,false)
  await page.locator('#music').press('Home')
  await page.keyboard.press('Escape')
  // Only seed the disposable browser profile after testing real record persistence.
  const records = {campaign:23645,act:5,time:387.6,endless:52490,wave:21}
  await page.evaluate(best=>localStorage.setItem('gilded-loom:records',JSON.stringify(best)),records)
  await page.reload()
  await page.waitForFunction(()=>!!window.__GILDED_LOOM_QA__)
  assert.equal((await state()).reduced,true)
  assert.equal(await page.inputValue('#music'),'0')
  assert.deepEqual((await state()).best,records)
  await page.setViewportSize({width:1280,height:720})
  if ((await state()).language!=='en') await page.keyboard.press('l')
  await stage('title')
  await layout()
  assert.deepEqual(await page.locator('#records dd').allTextContents(),['23,645','V','06:27','52,490','21'])
  await capture(resolve(dir,'m3_title_records_en.png'))
  await stage('defeat')
  await page.click('#replay')
  assert.equal((await state()).game.hp,5)
  assert.ok((await state()).game.reduced)
  await stage('defeat')
  await page.click('#homeButton')
  assert.equal((await state()).mode,'title')
  assert.deepEqual(errors,[])
  console.log('PASS |',checks,'scenes,',saved.size,'showcase PNGs, records, dialog and defeat controls')
  console.log('PASS | live controls, gesture audio, pause, restart, language, mute, reduced motion, reload | 0 console, page or request errors')
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  server.close()
}
