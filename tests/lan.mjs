// Exercise a real Tauri window and the embedded, production browser bundle.
// Run after npm run build on Linux with a display and private IPv4 interface.
import { testApi } from './localApi.mjs'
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
async function desktop(command) {
  next = command
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Desktop timeout: ' + command)), 10000)
    reply = (value) => {
      clearTimeout(timer)
      if (value.error) reject(Error(command + ' ' + value.error))
      else resolve(value)
    }
  })
}
// This driver only exists in a temporary copy of dist. No test hooks in the app.
async function driver(endpoint) {
  const q = (s) => document.querySelector(s)
  const wait = async (s) => {
    for (let i = 0; i < 100; i++) {
      if (q(s)) return q(s)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw Error(s + ' missing')
  }
  async function command(cmd) {
    if (cmd === 'api-stop') {
      ;(await wait('.api-active')).click()
      return {}
    }
    if (cmd.startsWith('api-')) {
      localStorage.setItem('frameboard-ribbon', 'off')
      if (q('.lan-drawer.expanded')) q('.lan-card .open-settings').click()
      else if (q('.editor')) {
        q('.lan-indicator').click()
        ;(await wait('.lan-card .open-settings')).click()
      } else {
        ;(await wait('.brand:enabled')).click()
        ;(await wait('.q-menu .open-settings')).click()
      }
      const toggle = await wait('.api-toggle[role=switch]')
      const state = () =>
        toggle.getAttribute('aria-checked') === 'true'
          ? q('.api-write[aria-pressed=true]')
            ? 'write'
            : 'read'
          : 'off'
      const before = state()
      const settled = async () => {
        await Promise.resolve()
        await wait('.api-settings[aria-busy=false]')
      }
      if (
        cmd === 'api-off' ||
        cmd === 'api-burst' ||
        cmd === 'api-fail' ||
        (before === 'off' && cmd !== 'api-state')
      ) {
        toggle.click()
        if (cmd === 'api-burst') for (let i = 0; i < 8; i++) toggle.click()
        await settled()
      }
      if (cmd === 'api-write' || cmd === 'api-read') {
        ;(await wait('.' + cmd)).click()
        await settled()
      }
      const result = {
        before,
        after: state(),
        badge: !!q('.api-active'),
        failed: !!q('.api-settings [role=alert]'),
      }
      q('.settings-close').click()
      for (let i = 0; i < 40 && q('.lan-settings'); i++) await new Promise((r) => setTimeout(r, 25))
      return result
    }
    if (cmd === 'address') {
      await wait('.frame')
      return { ip: (await window.__TAURI_INTERNALS__.invoke('share_addresses'))[0] }
    }
    if (cmd.startsWith('port:')) {
      if (q('.lan-drawer.expanded')) q('.lan-card .open-settings').click()
      else {
        ;(await wait('.brand:enabled')).click()
        ;(await wait('.q-menu .open-settings')).click()
      }
      const input = await wait('#lan-port')
      const previous = input.value
      const put = async (value) => {
        input.value = value
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await Promise.resolve()
      }
      const active = q('.port-active')?.textContent
      const invalid = []
      for (const bad of ['', '0', '-1', '1023', '65536', '1.5', '2e4', '6000', ' 3000']) {
        await put(bad)
        invalid.push(!!q('.port-save').disabled && !!q('#port-error').textContent.trim())
      }
      const wanted = cmd.slice(5)
      if (wanted === 'reset') q('.port-default').click()
      else await put(wanted)
      await Promise.resolve()
      q('.port-save').click()
      for (let n = 0; n < 30 && q('#lan-port'); n++)
        await new Promise((resolve) => setTimeout(resolve, 30))
      if (q('#lan-port')) throw Error('Could not save LAN settings')
      return { previous, active, invalid }
    }
    if (cmd === 'start' || cmd === 'busy') {
      localStorage.setItem('frameboard-ribbon', 'off')
      if (!q('.editor')) (await wait('.frame')).click()
      if (!q('.lan-drawer.expanded')) (await wait('.open-share')).click()
      ;(await wait('.lan-drawer.expanded .start-share:enabled')).click()
      if (cmd === 'busy') {
        const error = (await wait('.lan-start-error')).textContent
        return { errorShown: !!error, sharing: !!q('.lan-card textarea') }
      }
      const link = (await wait('.lan-card textarea')).value
      await wait('.lan-card img')
      return { link }
    }
    if (cmd === 'toggle') q('.lan-indicator').click()
    if (cmd === 'draw') {
      const d = await wait('.drawing')
      d.setPointerCapture = () => {}
      const r = d.getBoundingClientRect()
      for (const [i, name] of ['pointerdown', 'pointermove', 'pointermove', 'pointerup'].entries())
        d.dispatchEvent(
          new PointerEvent(name, {
            bubbles: true,
            pointerType: 'pen',
            pointerId: 6,
            clientX: r.x + r.width * (0.1 + i * 0.1),
            clientY: r.y + r.height * (0.22 + i * 0.01),
          }),
        )
    }
    if (cmd === 'undo') q('.editor .step-back').click()
    if (cmd === 'redo') q('.editor .step-forward').click()
    if (cmd === 'next') document.querySelectorAll('.frame')[1].click()
    if (cmd === 'stop') {
      if (!q('.lan-drawer.expanded')) q('.lan-indicator').click()
      ;(await wait('.stop-share')).click()
    }
    return {
      expanded: q('.lan-indicator')?.getAttribute('aria-expanded') === 'true',
      pens: Array.from(document.querySelectorAll('.drawing [data-kind=pen]'), (el) => [
        el.dataset.object,
        el.querySelector('polyline').getAttribute('points'),
      ]),
      layer: q('.drawing [data-kind=pip]')?.dataset.object,
      gallery: document.querySelectorAll('.gallery-strip button').length,
      editing: !!q('.editor'),
      platform:
        document.body.innerText.includes('Platform') ||
        Array.from(document.querySelectorAll('input,textarea')).some((e) => e.value === 'Platform'),
      preview: !!q('.player'),
      activePort: q('.lan-card textarea') ? new URL(q('.lan-card textarea').value).port : undefined,
      text: document.body.innerText.slice(-150),
    }
  }
  let result = ''
  for (;;) {
    const cmd = await (await fetch(endpoint, { method: 'POST', body: result })).text()
    result = ''
    if (cmd)
      try {
        result = JSON.stringify(await command(cmd))
      } catch (e) {
        result = JSON.stringify({ error: e.message })
      }
    await new Promise((resolve) => setTimeout(resolve, 75))
  }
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
  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', (err) => {
    errors.push(err)
    console.error(err.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().replaceAll(link, '[link]'))
  })
  await page.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        window.socket = this
        this.addEventListener('message', (e) => {
          const frame = JSON.parse(e.data)
          if (frame.draft) window.received = frame
        })
      }
      send(data) {
        if (data.startsWith('{')) {
          const request = JSON.parse(data)
          if (request.draft) window.submitted = request.draft
        }
        super.send(data)
      }
    }
  })
  const q = (s) => page.locator(s)
  await page.goto(firstShare.link)
  await page.waitForTimeout(500)
  assert.equal(await q('.editor').count(), 0)
  assert.equal((await desktop('read')).expanded, true)
  // Even an authenticated, read-only socket that never confirms the draft
  // must leave the invitation visible.
  await page.evaluate(
    (token) =>
      new Promise((resolve, reject) => {
        const probe = new WebSocket('ws://' + location.host + '/ws')
        probe.onopen = () => probe.send(token)
        probe.onerror = () => reject(Error('probe failed'))
        probe.onmessage = ({ data }) => {
          if (JSON.parse(data).draft) {
            probe.close()
            resolve()
          }
        }
      }),
    new URL(link).hash.slice(1),
  )
  assert.equal((await desktop('read')).expanded, true)
  await page.goto('about:blank')
  await page.goto(link)
  const drawing = q('.drawing')
  await drawing.waitFor()
  await page.waitForFunction(() => document.querySelector('.drawing img')?.naturalWidth)
  assert.equal((await desktop('read')).expanded, false)
  await desktop('toggle')
  assert.equal((await desktop('read')).expanded, true)
  await combined(page)
  const media = await q('.drawing img').first().getAttribute('src')
  const base = new URL(media, origin)
  await writeFile(dir + '/project/images/hidden.png', 'not public')
  assert.equal((await fetch(new URL('hidden.png', base))).status, 404)
  const pens = q('.drawing [data-kind=pen]')
  await desktop('draw')
  await pens.first().waitFor()
  const compare = async () => {
    const remote = await pens.evaluateAll((list) =>
      list.map((el) => [el.dataset.object, el.querySelector('polyline').getAttribute('points')]),
    )
    assert.deepEqual((await desktop('read')).pens, remote)
    return remote
  }
  const first = await compare()
  const r = await drawing.boundingBox()
  await page.mouse.move(r.x + 80, r.y + 240)
  await page.mouse.down()
  await page.mouse.move(r.x + 280, r.y + 260, { steps: 10 })
  assert.equal((await desktop('read')).pens.length, 1)
  await page.mouse.up()
  await q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  const both = await compare()
  assert.equal(both.length, 2)
  assert.equal((await desktop('read')).expanded, true)
  await desktop('toggle')
  assert.equal((await desktop('read')).expanded, false)
  console.log('Drawer waits for draft receipt and respects manual toggle OK')
  await desktop('undo')
  await pens.nth(1).waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await q('.editor .step-forward').tap()
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  console.log('Bidirectional pen geometry, IDs, step boundaries and history OK')
  // A concurrent desktop edit must not overwrite an ongoing pointer gesture.
  await page.mouse.move(r.x + 80, r.y + 320)
  await page.mouse.down()
  await page.mouse.move(r.x + 200, r.y + 345, { steps: 5 })
  await desktop('undo')
  await q('.sync-dialog').waitFor()
  await page.mouse.up()
  await q('.sync-dialog .bg-teal-9').tap()
  await q('.sync-dialog').waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await desktop('redo')
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  const exact = await page.evaluate(() => [
    window.submitted.scene.marks,
    window.received.draft.scene.marks,
  ])
  assert.deepEqual(...exact)
  assert.equal(await page.evaluate(() => window.received.draft.scene.action), '')
  await page.evaluate(() => window.socket.close())
  await q('.sync-dialog').waitFor()
  await desktop('undo')
  await q('.sync-dialog').waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await desktop('redo')
  await pens.nth(1).waitFor()
  await page.reload()
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  console.log('Concurrent edit and reconnect OK')
  const sync = () => q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  const pip = q('.drawing [data-kind=pip]')
  await q('[data-tab=montage]').tap()
  await q('.ribbon-command').filter({ hasText: 'picture_in_picture_alt' }).tap()
  await page.mouse.move(r.x + 390, r.y + 210)
  await page.mouse.down()
  await page.mouse.move(r.x + 590, r.y + 360, { steps: 10 })
  await page.mouse.up()
  await pip.waitFor()
  await sync()
  const layer = await pip.getAttribute('data-object')
  assert.equal((await desktop('read')).layer, layer)
  await q('.inline-look .image-rotation').fill('26')
  await sync()
  await q('.ribbon-command').filter({ hasText: 'settings' }).tap()
  await q('.layer-through').selectOption({ index: 1 })
  await sync()
  await page.mouse.click(15, 130)
  await q('.layer-through').waitFor({ state: 'detached' })
  await q('.ribbon-command').filter({ hasText: 'delete_outline' }).tap()
  await sync()
  assert.equal((await desktop('read')).layer, undefined)
  await desktop('undo')
  await pip.waitFor()
  assert.equal(await pip.getAttribute('data-object'), layer)
  console.log('Layer creation, change, delete and desktop undo OK')
  await q('.editor input[type=file]').first().setInputFiles('src-tauri/icons/icon.png')
  await q('.gallery-strip button').nth(4).waitFor({ state: 'attached' })
  await q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  assert.equal((await desktop('read')).gallery, 5)
  const item = (await read()).gallery.at(-1)
  assert.deepEqual(
    await readFile(dir + '/project/images/' + item.image),
    await readFile('src-tauri/icons/icon.png'),
  )
  await q('.gallery-tab').tap()
  await page.waitForFunction(() => document.querySelector('.gallery-strip img')?.naturalWidth)
  await page.keyboard.press('Escape')
  await q('.touch-tools button').first().tap()
  await q('.editor .scale').waitFor()
  await page.keyboard.press('0')
  await q('.editor .scale').waitFor({ state: 'detached' })
  await q('[data-tab=montage]').tap()
  await q('.ribbon-command').filter({ hasText: 'content_cut' }).tap()
  await q('.cutout-choice button').first().tap()
  await q('.wand-stage canvas').waitFor()
  await q('.touch-tools button').nth(3).tap()
  await q('.wand-stage canvas').tap()
  await q('.apply-region').tap()
  await sync()
  const mask = await page.evaluate(() =>
    window.received.draft.scene.marks.find((m) => m.type === 'mask'),
  )
  assert(mask.id && mask.points.length >= 3)
  await page.keyboard.press('r')
  await q('.player').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  const expected = await page.evaluate(() => window.received.draft.scene.marks)
  await q('.editor .done').tap()
  await drawing.waitFor({ state: 'detached' })
  await delay(350)
  const saved = (await read()).scenes[0]
  assert.equal(saved.image, item.image)
  assert.deepEqual(saved.marks, expected)
  assert(saved.action.length > 0)
  assert.equal((await fetch(base)).status, 404)
  assert.equal(saved.marks.find((m) => m.id === layer).layer.rotation, 26)
  assert.deepEqual(
    saved.marks.filter((m) => m.type === 'pen').map((m) => [m.id, m.points.join(' ')]),
    both,
  )
  await desktop('next')
  await drawing.waitFor()
  await q('.layers-tab').tap()
  await q('.level.inherited .name').first().tap()
  await q('.inline-look .image-rotation').fill('-19')
  await sync()
  assert.equal(
    await page.evaluate(
      () => window.received.draft.linked[0].marks.find((m) => m.type === 'pip').layer.rotation,
    ),
    -19,
  )
  await q('.cancel-edit').tap()
  await drawing.waitFor({ state: 'detached' })
  assert.deepEqual((await read()).scenes[0].marks, expected)
  await desktop('stop')
  await delay(300)
  await assert.rejects(fetch(origin))
  const nextShare = await desktop('start')
  assert.equal(new URL(nextShare.link).port, nextPort)
  await desktop('stop')
  console.log('Changed port applies on next start OK')
  assert.deepEqual(errors, [])
  console.log('Access, gallery, original bytes, preview, save, scene switch, discard and stop OK')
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
