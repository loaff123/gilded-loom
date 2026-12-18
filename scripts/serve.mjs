import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { readFile, realpath } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const mime = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.png':'image/png'}

export async function serve(directory, prefix = '/', port = 0) {
  const root = await realpath(directory)
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname)
      if (!path.startsWith(prefix)) throw Error()
      const name = path.slice(prefix.length) || 'index.html'
      if (!/^[\w./-]+$/.test(name) || name.includes('..') || name.startsWith('/')) throw Error()
      const file = await realpath(resolve(root, name))
      if (!file.startsWith(root + sep)) throw Error()
      const data = await readFile(file)
      res.writeHead(200, {'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'})
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return { server, base: 'http://127.0.0.1:' + server.address().port + prefix }
}

if (process.argv[2] === '--play') {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url))
  // Keep the same origin for local records and settings when possible.
  const { server, base } = await serve(dist, '/', 48716).catch(error => {
    if (error.code !== 'EADDRINUSE') throw error
    return serve(dist)
  })
  const smoke = process.env.GILDED_LOOM_SMOKE === '1'
  try {
    const response = await fetch(base)
    if (!response.ok || !(await response.text()).includes('<canvas')) throw Error('Missing game page')
    console.log('Gilded Loom  ' + base)
    if (!smoke) {
      console.log('Keep this window open while playing. Press Ctrl+C to stop.')
      execFile('cmd.exe', ['/d','/c','start','""',base], { windowsHide:true, windowsVerbatimArguments:true }, error => {
        if (error) console.error('Open the address above in a browser.')
      })
    }
  } catch (error) {
    server.close()
    throw error
  }
  if (smoke) server.close()
}
