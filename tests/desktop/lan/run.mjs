import { checkSharedMedia } from './checkSharedMedia.mjs'
import { checkConcurrentEdits } from './checkConcurrentEdits.mjs'
import { checkRemote } from './checkRemote.mjs'
// Exercise a real Tauri window and the embedded, production browser bundle.
// Run after npm run build on Linux with a display and private IPv4 interface.
import { testApi } from '../api/localApi.mjs'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { createServer as netServer } from 'node:net'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtemp, cp, rm, writeFile, readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { driver } from './driver.mjs'

const dir = await mkdtemp(tmpdir() + '/frameboard-lan-')
const key = '/' + randomUUID()
let next, reply
const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.url !== key) return res.writeHead(404).end()
  let raw = ''
  for await (const chunk of req) raw += chunk
  if (raw) reply?.(JSON.parse(raw))
  res.end(next || '')
  next = ''
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const host = 'http://127.0.0.1:' + server.address().port
/**
 * Send a command to the isolated Tauri test window.
 * @param command - Command name.
 * @returns A promise resolving to the desktop reply.
 */
async function desktop(command) {
  next = command
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Desktop timeout: ' + command)), 10000)
    /**
     * Resolve the waiting desktop command or report a driver error.
     * @param value - Response payload.
     * @returns Nothing.
     */
    reply = (value) => {
      clearTimeout(timer)
      if (value.error) reject(Error(command + ' ' + value.error))
      else resolve(value)
    }
  })
}
let app, browser, occupied
try {
  await cp('dist', dir + '/web', { recursive: true })
  const html = await readFile('dist/index.html', 'utf8')
  await writeFile(
    dir + '/web/index.html',
    html.replace('</body>', '<script type="module" src="/driver.js"></script></body>'),
  )
  await writeFile(
    dir + '/web/driver.js',
    '(' + driver.toString() + ')(' + JSON.stringify(host + key) + ')',
  )
  const config = {
    build: { frontendDist: dir + '/web' },
    app: {
      security: {
        csp:
          "default-src 'self' ipc: http://ipc.localhost; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src ipc: http://ipc.localhost 'self' " +
          host,
      },
    },
  }
  execFileSync('cargo', ['build', '--locked', '--features', 'tauri/custom-protocol'], {
    cwd: 'src-tauri',
    env: { ...process.env, TAURI_CONFIG: JSON.stringify(config) },
    stdio: 'inherit',
  })
  /**
   * Start the test application with isolated user storage.
   * @returns The desktop child process.
   */
  const launch = () =>
    spawn('src-tauri/target/debug/frameboard', [], {
      env: {
        ...process.env,
        HOME: dir,
        FRAMEBOARD_DIR: dir + '/project',
        XDG_DATA_HOME: dir + '/data',
        XDG_CACHE_HOME: dir + '/cache',
        XDG_CONFIG_HOME: dir + '/config',
        WEBKIT_DISABLE_DMABUF_RENDERER: '1',
      },
      stdio: 'inherit',
    })
  app = launch()
  const { ip } = await desktop('address')
  const combined = await testApi(dir, desktop, async () => {
    const exited = once(app, 'exit')
    app.kill()
    await exited
    app = launch()
    await desktop('address')
  })
  const restart = once(app, 'exit')
  app.kill()
  await restart
  await rm(dir + '/project', { recursive: true })
  app = launch()
  await desktop('address')
  // Only test against the isolated example profile. Do not expose a server on
  // the normal default port while checking edits, retries and blocked starts.
  occupied = netServer((socket) => socket.destroy())
  occupied.listen(0, ip)
  await once(occupied, 'listening')
  const testPort = String(occupied.address().port)
  assert.notEqual(testPort, '37357')
  const initial = await desktop('port:' + testPort)
  assert.equal(initial.previous, '37357')
  assert(initial.invalid.every(Boolean))
  await delay(1300)
  const exited = once(app, 'exit')
  app.kill()
  await exited
  app = launch()
  const persisted = await desktop('port:' + testPort)
  assert.equal(persisted.previous, testPort)
  assert.deepEqual(await desktop('busy'), { errorShown: true, sharing: false })
  await new Promise((resolve) => occupied.close(resolve))
  const firstShare = await desktop('start')
  assert.equal(new URL(firstShare.link).port, testPort)
  await desktop('stop')
  await delay(200)
  const { link } = await desktop('start')
  const { origin } = new URL(link)
  assert.equal(new URL(link).port, testPort)
  assert(new URL(link).hash !== new URL(firstShare.link).hash)
  const reset = await desktop('port:reset')
  assert(reset.active.includes(testPort))
  // Reserve a second test port without opening another LAN interface.
  occupied.listen(0, '127.0.0.1')
  await once(occupied, 'listening')
  const nextPort = String(occupied.address().port)
  await new Promise((resolve) => occupied.close(resolve))
  assert.notEqual(nextPort, '37357')
  assert.notEqual(nextPort, testPort)
  const restored = await desktop('port:' + nextPort)
  assert.equal(restored.previous, '37357')
  assert.equal((await desktop('read')).activePort, testPort)
  console.log('Default, invalid input, app restart, occupied port, reuse, new key and active port OK')
  /**
   * Read the persisted test board.
   * @returns A promise resolving to the parsed storyboard.
   */
  const read = async () => JSON.parse(await readFile(dir + '/project/board.json', 'utf8'))
  assert.equal((await fetch(origin + '/board.json')).status, 404)
  assert.equal((await fetch(origin + '/_frameboard')).status, 404)
  assert.equal((await fetch(origin + '/media/wrong/image/blick-clean.webp')).status, 403)
  assert.equal((await fetch(origin + '/ws', { headers: { Origin: 'https://example.net' } })).status, 403)
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const page = await browser.newPage({
    locale: 'de-DE',
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
  })
  const { errors, q, drawing, base, pens, compare, first, r, both } = await checkRemote({
    page,
    link,
    firstShare,
    desktop,
    combined,
    origin,
    dir,
  })
  const { sync, layer } = await checkConcurrentEdits({ page, r, desktop, q, compare, first, pens, both })
  await checkSharedMedia({
    read,
    dir,
    q,
    page,
    sync,
    drawing,
    base,
    layer,
    both,
    desktop,
    origin,
    nextPort,
    errors,
  })
} finally {
  if (occupied?.listening) occupied.close()
  app?.kill()
  await browser?.close()
  server.close()
  await rm(dir, { recursive: true, force: true })
  // Never leave the temporary test driver in the normal desktop executable.
  execFileSync('cargo', ['build', '--locked', '--features', 'tauri/custom-protocol'], {
    cwd: 'src-tauri',
    stdio: 'inherit',
  })
}
