import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const root = new URL('./dist/', import.meta.url)
const port = Number(process.env.PORT || 3030)
const address = 'http://127.0.0.1:' + port
const openOnWindows = process.platform === 'win32' && process.argv.includes('--open')
function openTrainer() {
  execFile('explorer.exe', [address], { windowsHide: true }, () => {})
}
if (!existsSync(new URL('index.html', root))) {
  console.error('Run npm run build before starting the trainer.')
  process.exit(1)
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

createServer(async (request, response) => {
  const path = request.url?.split('?')[0] || '/'
  if (path === '/health') {
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('Opening Trainer')
    return
  }
  const file = path === '/' ? 'index.html' : path.slice(1)
  const mime = types[extname(file)]
  if (!mime || !/^(assets\/)?[\w.-]+$/.test(file)) {
    response.writeHead(404).end()
    return
  }
  try {
    const contents = await readFile(new URL(file, root))
    response.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': file.startsWith('assets/') ? 'max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    }).end(contents)
  } catch {
    response.writeHead(404).end()
  }
}).on('error', async error => {
  if (openOnWindows && error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(address + '/health', { signal: AbortSignal.timeout(1200), redirect: 'error' })
      if (await response.text() === 'Opening Trainer') return openTrainer()
    } catch { /* A different app may already have the port. */ }
  }
  console.error(error.code === 'EADDRINUSE'
    ? 'Port ' + port + ' is in use. Check ' + address + ' or set PORT to a different number.'
    : error.message)
  process.exitCode = 1
}).listen(port, '127.0.0.1', () => {
  console.log('Pedro Chess is ready at ' + address)
  if (openOnWindows) openTrainer()
})
