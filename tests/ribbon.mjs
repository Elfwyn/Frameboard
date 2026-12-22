import { chromium } from 'playwright'
import { createServer } from 'vite'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile, mkdtemp, rm, readFile } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-ribbon-'))
const { board, assets } = JSON.parse(
  execFileSync('unzip', ['-p', 'docs/Beispiele.zip', 'Beispiele/Drei am Gleis.frameboard.json'], {
    maxBuffer: 24 * 1024 * 1024,
  }),
)
await mkdir(path.join(dir, 'images'))
for (const [image, data] of Object.entries(assets))
  await writeFile(path.join(dir, 'images', image), Buffer.from(data.split(',')[1], 'base64'))
board.scenes.push({ ...board.scenes[0], id: 'two', title: 'Zweite Szene', marks: [] })
await mkdir(path.join(dir, 'audio'))
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-f',
  'lavfi',
  '-i',
  'sine=frequency=480:duration=12',
  path.join(dir, 'audio', 'test.wav'),
])
board.track = { file: 'test.wav', label: 'Test' }
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5485, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1280, height: 840 } })
page.setDefaultTimeout(4500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const q = (s) => page.locator(s).first()
const click = (s) => q(s).click()
const tab = (name) => click('[data-tab=' + name + ']')
const cmd = (label) => click('.ribbon-command[aria-label="' + label + '"]')
const shot = async (n) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') })
}
async function art() {
  return q('.drawing').evaluate((el) =>
    [...el.querySelectorAll('g[data-pick] image')].map((img) => img.getAttribute('href').length),
  )
}
async function lea(button = 'left') {
  const box = await q('.drawing').boundingBox()
  await page.mouse.click(box.x + (830 * box.width) / 1280, box.y + (260 * box.height) / 720, { button })
}
async function menu(action) {
  await lea('right')
  await click('.editor-menu [data-order=' + action + ']')
  await q('.editor-menu').waitFor({ state: 'detached' })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await q('.frame').waitFor()
  assert.equal(await page.locator('.app-ribbon').count(), 0)
  await click('.topbar .toggle-ribbon')
  await tab('scene')
  await q('.ribbon-body select').selectOption('two')
  assert.match(await q('.ribbon-context').innerText(), /Zweite/)
  await page.reload()
  await q('.app-ribbon').waitFor()
  await shot('board')
  await tab('project')
  await cmd('Sprache')
  await q('.q-menu').waitFor()
  await page.keyboard.press('Escape')
  await tab('board')
  await click('.frame')
  await q('.drawing').waitFor()
  const [a, b, c] = await art()
  assert.equal(new Set([a, b, c]).size, 3)
  await menu('forward')
  assert.deepEqual(await art(), [b, a, c])
  await menu('backward')
  assert.deepEqual(await art(), [a, b, c])
  await menu('bringToFront')
  assert.deepEqual(await art(), [b, c, a])
  await lea('right')
  assert.equal(await q('.editor-menu [data-order=forward]').getAttribute('aria-disabled'), 'true')
  await click('.editor-menu [data-order=sendToBack]')
  await q('.editor-menu').waitFor({ state: 'detached' })
  await q('.drawing [data-artwork=base]').waitFor()
  await cmd('Rückgängig')
  assert.deepEqual(await art(), [b, c, a])
  await lea()
  await q('.app-ribbon [data-order=backward]').waitFor()
  await shot('layers')
  await cmd('Ebenen')
  await q('.ribbon-levels').waitFor()
  await page.keyboard.press('Escape')
  await q('.ribbon-levels').waitFor({ state: 'detached' })
  await click('.ribbon-page.next')
  await q('.ribbon-page.prev').waitFor()
  await click('.ribbon-page.prev')
  await q('.ribbon-page.prev').waitFor({ state: 'detached' })
  await click('.app-ribbon [data-order=backward]')
  assert.deepEqual(await art(), [b, a, c])
  await click('.app-ribbon [data-order=bringToFront]')
  await cmd('Eigenschaften')
  await q('.q-menu .layer-fields').waitFor()
  await page.keyboard.press('Escape')
  await tab('picture')
  await cmd('Bild zuschneiden')
  await q('[data-tab=cropImage]').waitFor()
  await cmd('Abbrechen')
  await tab('montage')
  await cmd('Motiv freistellen')
  await q('.cutout-picker').waitFor()
  await page.keyboard.press('Escape')
  await tab('drawDirection')
  await shot('tools')
  await click('.fold-ribbon')
  await page.setViewportSize({ width: 1060, height: 536 })
  await q('.drawing').scrollIntoViewIfNeeded()
  for (const y of [0.12, 0.52, 0.9]) {
    const box = await q('.drawing').boundingBox()
    await page.mouse.click(box.x + box.width * 0.656, box.y + box.height * y, { button: 'right' })
    const list = q('.editor-menu')
    await list.waitFor()
    await page.waitForTimeout(330)
    const r = await list.boundingBox()
    assert.ok(r.y >= -0.5 && r.y + r.height <= 536.5, JSON.stringify(r))
    assert.equal(await list.evaluate((m) => m.scrollTop), 0)
    if (y === 0.52) await shot('context')
    await list.evaluate((m) => (m.scrollTop = m.scrollHeight))
    await page.keyboard.press('Escape')
    await list.waitFor({ state: 'detached' })
  }
  await click('.editor .toggle-ribbon')
  await cmd('Fertig')
  await q('.editor').waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.locator('.status').filter({ hasText: 'Gespeichert' }).first().waitFor()
  const saved = JSON.parse(await readFile(path.join(dir, 'board.json'), 'utf8'))
  assert.equal(saved.scenes[0].marks.at(-1).layer.image, 'person-7.png')
  await click('.switch-view')
  await page.locator('.choose-concept').nth(1).click()
  await shot('gallery')
  await click('.switch-view')
  await tab('track')
  await cmd('Rhythmus')
  await tab('beatMarks')
  await shot('rhythm')
  await tab('scenes')
  await cmd('Storyboard')
  await page.keyboard.press('Control+F1')
  await q('.app-ribbon').waitFor({ state: 'detached' })
  await page.reload()
  await q('.frame').waitFor()
  assert.equal(await page.locator('.app-ribbon').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Ribbon persistence and contexts, four layer commands, undo, save, menu bounds and scrolling OK',
  )
} catch (err) {
  await shot('fail')
  console.error(errors)
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
