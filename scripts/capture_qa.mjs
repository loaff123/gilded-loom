import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root,'dist')
const dir = resolve(root,'qa/screenshots')
const temp = resolve(root,'qa/tmp')
const prefix = '/games/gilded-loom/'
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png'}
const server = createServer(async (req,res)=>{
  const url = new URL(req.url,'http://127.0.0.1')
  const file = resolve(dist,url.pathname.slice(prefix.length) || 'index.html')
  try {
    if (!url.pathname.startsWith(prefix) || !file.startsWith(dist+sep)) throw new Error('Out of scope')
    const body = await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream'})
    res.end(body)
  } catch { res.writeHead(404).end() }
})
await readFile(resolve(dist,'index.html'))
await mkdir(dir,{recursive:true})
await mkdir(temp,{recursive:true})
process.env.TEMP = process.env.TMP = process.env.TMPDIR = temp
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const base = 'http://127.0.0.1:'+server.address().port+prefix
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
  const stage = name => page.evaluate(name=>window.__GILDED_LOOM_QA__.stage(name),name)
  const layout = async () => {
    const problems = await page.evaluate(()=>{
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight)
        issues.push('document overflow')
      for (const el of document.querySelectorAll('canvas,button,dialog:modal,dialog:modal p,dialog:modal label')) {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (r.left<-.5 || r.top<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 ||
            el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
          issues.push([el.id||el.tagName,r.toJSON(),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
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
  console.log('OfflineAudioContext, 12 simultaneous voices',mix)
  const names = {title:'title',weaving:'weaving',cinch:'cinch_tapestry',pluck:'pluck_wave'}
  for (const [width,height] of [[1280,720],[960,600]]) {
    await page.setViewportSize({width,height})
    for (const language of ['zh','en']) {
      if ((await state()).language!==language) await page.keyboard.press('l')
      for (const [name,suffix] of Object.entries(names)) {
        await stage(name)
        await layout()
        const {game} = await state()
        if (name==='weaving') assert.ok(game.thread.used>700 && game.strings.length===1)
        if (name==='cinch') assert.ok(game.stamps.length===3 && game.washes[0].age<.21 && game.converted===5)
        if (name==='pluck') assert.ok(game.plucks===1 && game.needles.length===5 && game.strings[0].vibration<.55)
        const dest = width===1280 && language==='zh' ? dir : temp
        const file = dest===dir ? 'm1_'+suffix+'.png' : [width,language,name].join('_')+'.png'
        await page.screenshot({path:resolve(dest,file)})
        if (name==='title') {
          await page.click('#guide')
          await layout()
          await page.keyboard.press('Escape')
          await page.waitForSelector('dialog',{state:'hidden'})
        }
      }
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog:modal')
      await layout()
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog',{state:'hidden'})
      console.log('Layout + scene assertions passed',width,height,language)
    }
  }

  // Exercise the actual bindings outside staging, including gesture unlock and pause.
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
  await page.waitForFunction(()=>window.__GILDED_LOOM_QA__.inspect().reduced)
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
  assert.deepEqual(errors,[])
  console.log('PASS | live controls, gesture audio, pause, restart, language, mute, reduced motion, reload | 0 console, page or request errors')
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  server.close()
}
