import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const { version } = JSON.parse(await readFile(join(root,'package.json'), 'utf8'))
assert.match(version, /^\d+\.\d+\.\d+$/)
const name = 'gilded-loom-html5-v' + version + '.zip'
const temp = resolve(root,'qa/tmp')
await mkdir(temp, {recursive:true})
await mkdir(join(root,'release'), {recursive:true})
process.env.TEMP = process.env.TMP = process.env.TMPDIR = temp
const run = (cmd, args) => execFileSync(cmd, args, {cwd:root, stdio:'inherit', windowsHide:true})
if (process.platform === 'win32') run('cmd.exe', ['/d','/c','pnpm.cmd','run','build'])
else run('pnpm', ['run','build'])

const scratch = await mkdtemp(join(temp,'release-'))
const zip = join(scratch, name)
const extracted = join(scratch, 'game')
try {
  run('python', ['-B','scripts/archive.py',zip,extracted])
  const files = await readdir(extracted, {recursive:true})
  assert.ok(files.includes('index.html'))
  for (const file of files.filter(name => /\.(?:html|m?js|css)$/i.test(name))) {
    const content = await readFile(join(extracted,file), 'utf8')
    assert.doesNotMatch(content, /https?:\/\/|["'\x60(=\s]\/\/|(?<![\w.-])\/assets\//i,
      'Expected only relative asset URLs in ' + file)
  }
  await testGame(files.filter(name => name.endsWith('.png')).map(name => name.replaceAll('\\','/')))
  const size = (await stat(zip)).size
  await rename(zip, join(root, 'release', name))
  console.log('PASS | release/' + name + ' (' + size + ' bytes)')
} finally {
  assert.equal(scratch.startsWith(join(temp,'release-')),true)
  await rm(scratch, {recursive:true, force:true, maxRetries:3})
}

async function testGame(sprites) {
  // A nested iframe catches accidental domain-root paths even on a local server.
  const {server, base} = await serve(extracted, '/games/gilded-loom/')
  const errors = []
  let browser
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless:true, args:['--disable-background-networking','--disable-extensions','--disable-sync'],
    })
    const page = await browser.newPage({viewport:{width:1280,height:720}, serviceWorkers:'block'})
    page.setDefaultTimeout(10000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('requestfailed', r => errors.push('Failed request ' + r.url()))
    page.on('response', r => { if (!r.ok()) errors.push(r.status() + ' ' + r.url()) })
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort())
    await page.setContent('<body style="margin:0"><iframe width="1280" height="720" style="border:0" sandbox="allow-scripts allow-same-origin" src="' + base + '"></iframe></body>')
    const game = page.frame({url:base})
    assert.ok(game, 'Game iframe failed to load')
    await game.waitForFunction(() => window.__GILDED_LOOM_QA__?.inspect().mode === 'title')
    await game.evaluate(async paths => {
      await Promise.all(paths.map(path => {
        const image = new Image()
        image.src = path
        return image.decode()
      }))
    }, sprites)
    await game.click('#play')
    await game.waitForFunction(() => window.__GILDED_LOOM_QA__.inspect().game?.time > .1)
    await page.keyboard.press('Escape')
    await game.waitForSelector('dialog:modal #resume:focus')
    assert.deepEqual(errors, [])
    console.log('Chrome iframe | title, campaign and pause | ' + sprites.length + ' PNGs decoded | 0 console, page or network errors')
  } finally {
    if (errors.length) console.error(errors)
    await browser?.close()
    server.close()
  }
}
