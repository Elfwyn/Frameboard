import { locale } from './capture-locale.mjs'
// Use the real Vue views with the bundled example only. Never start a LAN
// listener or create an invitation, even temporarily, for these illustrations.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-manual-'))
const out = 'tmp/pdfs'
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
await mkdir(out, { recursive: true })
await mkdir(path.join(dir, 'images'))
for (const { image } of board.scenes)
  await copyFile('storyboard/images/' + image, path.join(dir, 'images', image))
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { host: '127.0.0.1', port: 5489, hmr: false } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({
  locale,
  viewport: { width: 1024, height: 740 },
  hasTouch: true,
  deviceScaleFactor: 2,
})
page.setDefaultTimeout(6000)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s).first()
/**
 * Capture a sharing illustration.
 * @param name - Output name.
 * @param s - Optional CSS selector.
 * @returns A promise that resolves on completion.
 */
const capture = async (name, s) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(380)
  assert.equal(await page.locator('.lan-card img,.lan-card textarea').count(), 0)
  if (s === '.api-settings' || s === '.lan-settings form') {
    const { x, y, width, height } = await q(s).boundingBox()
    await page.screenshot({
      path: out + '/' + name + '.png',
      clip: { x: x - 10, y: y - 8, width: width + 20, height: height + 16 },
    })
    return
  }
  await (s ? q(s) : page).screenshot({ path: out + '/' + name + '.png', animations: 'disabled' })
}
try {
  const local = server.resolvedUrls.local[0]
  await page.goto(local)
  await q('.frame img').waitFor()
  await page.evaluate(() => {
    window.isTauri = true
    window.__TAURI_INTERNALS__ = {
      /**
       * Provide a simulated IPC callback handle.
       * @returns The fixture callback ID.
       */
      transformCallback: () => 1,
      /**
       * Simulate the desktop commands needed by the manual.
       * @param cmd - Command name.
       * @param args - Command arguments.
       * @returns A promise resolving to fixture response data.
       */
      invoke: async (cmd, args) => {
        if (cmd === 'enable_api') {
          if (args.write) throw Error('Expected read only')
          return
        }
        if (cmd === 'disable_api') return
        if (cmd === 'start_share') {
          if (args.port !== 37357) throw Error('Wrong default port')
          return 'http://example.invalid:37357/'
        }
        if (cmd === 'publish_share' || cmd === 'stop_share') return
        if (cmd === 'share_addresses') return ['example']
        throw Error('Unexpected request: ' + cmd)
      },
    }
  })
  await q('.frame').click()
  await q('.open-share').waitFor()
  await capture('lan-button', '.editor')
  await q('.open-share').tap()
  await page.waitForTimeout(300)
  await capture('lan-start', '.lan-card')
  await q('.lan-card .open-settings').tap()
  await q('#lan-port').waitFor()
  assert.equal(await q('#lan-port').inputValue(), '37357')
  await capture('lan-port', '.lan-settings form')
  await q('.api-toggle[aria-checked=false]').tap()
  await q('.api-read[aria-pressed=true]').waitFor()
  await capture('local-api', '.api-settings')
  await q('.api-toggle[aria-checked=true]').tap()
  await q('.api-active').waitFor({ state: 'detached' })
  await q('#lan-port').focus()
  await page.keyboard.press('F1')
  await q('.handbook[data-topic=lanPort]').waitFor()
  await page.keyboard.press('Escape')
  await q('.api-guide').tap()
  await q('.handbook[data-topic=localApi]').waitFor()
  await page.keyboard.press('Escape')
  await q('.lan-settings').waitFor({ state: 'detached' })
  await q('.lan-card .open-settings').tap()
  await q('.lan-settings .port-save').tap()
  await q('.lan-settings').waitFor({ state: 'detached' })
  await q('.lan-tab').focus()
  await page.keyboard.press('F1')
  await q('.handbook[data-topic=lan]').waitFor()
  await page.keyboard.press('Escape')
  await q('.lan-tab').tap()
  for (const [width, height] of [
    [640, 480],
    [760, 1024],
    [1366, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(350)
    const tab = await q('.lan-tab').boundingBox()
    const layers = await q('.layers-tab').boundingBox()
    assert(tab.x >= -1 && tab.width >= 44 && tab.x + tab.width < layers.x)
    await q('.lan-tab').tap()
    await page.waitForTimeout(300)
    const panel = await q('.lan-card').boundingBox()
    assert(panel.x >= -1 && panel.x + panel.width + tab.width <= layers.x)
    await q('.start-share').scrollIntoViewIfNeeded()
    await q('.start-share').tap()
    await q('.lan-card img').waitFor()
    await page.waitForFunction(() => document.querySelector('.lan-card img')?.naturalWidth > 0)
    await page.waitForTimeout(300)
    const code = await q('.lan-card img').boundingBox()
    const active = await q('.lan-card').boundingBox()
    assert(
      code.height >= 140 && code.y >= active.y && code.y + code.height <= active.y + active.height + 1,
    )
    assert(code.y >= 0 && code.y + code.height <= height)
    await q('.lan-tab').tap()
    await page.waitForTimeout(300)
    await q('.lan-tab').tap()
    await q('.stop-share').tap()
    await page.waitForTimeout(300)
    assert.equal(await q('.open-share').getAttribute('aria-expanded'), 'false')
  }
  await page.setViewportSize({ width: 1024, height: 740 })
  const scene = board.scenes[0]
  let socket
  await page.routeWebSocket('**/ws', (ws) => {
    socket = ws
    ws.onMessage(() => {
      ws.send(JSON.stringify({ media: '/example/' }))
      ws.send(JSON.stringify({ context: board }))
      ws.send(
        JSON.stringify({
          session: 1,
          rev: 1,
          history: { undo: false, redo: false },
          draft: { scene, linked: {} },
        }),
      )
    })
  })
  await page.route('**/example/*/*', (route) => {
    const file = path.basename(new URL(route.request().url()).pathname)
    assert(board.scenes.some((s) => s.image === file))
    return route.fulfill({ path: path.join(dir, 'images', file) })
  })
  await page.addInitScript(() => sessionStorage.setItem('link', 'illustration'))
  await page.goto(local + 'editor.html')
  await page.waitForFunction(() => document.querySelector('.drawing img')?.naturalWidth)
  await q('[data-tab=drawDirection]').tap()
  await capture('lan-tablet')
  // An incoming revision during a local gesture opens the conflict dialog.
  const box = await q('.drawing').boundingBox()
  await page.mouse.move(box.x + 155, box.y + 215)
  await page.mouse.down()
  await page.mouse.move(box.x + 270, box.y + 230, { steps: 10 })
  socket.send(
    JSON.stringify({
      session: 1,
      rev: 2,
      history: { undo: true, redo: false },
      draft: { scene, linked: {} },
    }),
  )
  await q('.sync-dialog .q-btn').waitFor()
  await page.mouse.up()
  await capture('lan-conflict', '.sync-dialog')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
