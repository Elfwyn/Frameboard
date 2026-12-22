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
const page = await browser.newPage({
  locale: 'de-DE',
  viewport: { width: 1280, height: 840 },
  deviceScaleFactor: process.env.SHOTS ? 2 : 1,
})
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
  // One continuous slider drag is one edit. The controls remain directly
  // accessible after undo and bind to the figure actually picked.
  const control = (name) => q('.app-ribbon .inline-look .' + name)
  const opacity = control('image-opacity')
  const opacityPercent = control('opacity-percent')
  const rotation = control('image-rotation')
  const degrees = control('degrees')
  const scale = control('image-scale')
  const percent = control('scale-percent')
  const setSize = async (value) => {
    await percent.fill(value)
    await percent.press('Enter')
  }
  const width = async () => Number(await q('.motif-box').getAttribute('width'))
  const original = await width()
  assert.equal(await percent.inputValue(), '100')
  await setSize('')
  assert.equal(await percent.inputValue(), '100')
  await setSize('0')
  assert.equal(await percent.inputValue(), '5')
  await cmd('Rückgängig')
  await setSize('9999')
  assert.equal(await percent.inputValue(), await scale.getAttribute('max'))
  assert.ok((await width()) > original)
  await cmd('Rückgängig')
  const corner = await q('[data-handle=scale]').boundingBox()
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2)
  await page.mouse.down()
  await page.mouse.move(corner.x + 30, corner.y + 48, { steps: 4 })
  await page.mouse.up()
  assert.ok((await width()) < original)
  assert.equal(Number(await percent.inputValue()), Math.round(((await width()) / original) * 1000) / 10)
  await cmd('Rückgängig')
  assert.equal(await percent.inputValue(), '100')
  const track = await scale.boundingBox()
  await page.mouse.move(track.x + track.width * 0.6, track.y + track.height / 2)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width * 0.4, track.y + track.height / 2, { steps: 8 })
  await page.mouse.up()
  assert.equal(await percent.inputValue(), await scale.inputValue())
  assert.ok((await width()) < original * 0.6)
  await page.keyboard.press('Control+z')
  assert.equal(await percent.inputValue(), '100')
  await setSize('82.5')
  assert.equal(await scale.inputValue(), '82.5')
  assert.ok(Math.abs((await width()) / original - 0.825) < 0.00001)
  await cmd('Rückgängig')
  assert.equal(await percent.inputValue(), '100')
  await cmd('Wiederholen')
  assert.equal(await percent.inputValue(), '82.5')
  const slider = await opacity.boundingBox()
  await page.mouse.move(slider.x + slider.width - 8, slider.y + slider.height / 2)
  await page.mouse.down()
  await page.mouse.move(slider.x + slider.width * 0.38, slider.y + slider.height / 2, { steps: 10 })
  await page.mouse.up()
  const changed = Number(await opacity.inputValue())
  assert.ok(changed > 25 && changed < 50)
  assert.equal(Number(await opacityPercent.inputValue()), changed)
  await page.keyboard.press('Control+z')
  assert.equal(await opacity.inputValue(), '100')
  assert.equal(await opacityPercent.inputValue(), '100')
  await cmd('Wiederholen')
  assert.equal(Number(await opacity.inputValue()), changed)
  for (const [typed, expected] of [
    ['', String(changed)],
    ['-10', '0'],
    ['123', '100'],
    ['34.5', '34.5'],
  ]) {
    await opacityPercent.fill(typed)
    await opacityPercent.press('Enter')
    assert.equal(await opacityPercent.inputValue(), expected)
    assert.equal(await opacity.inputValue(), expected)
  }
  await cmd('Rückgängig')
  assert.equal(await opacityPercent.inputValue(), '100')
  await cmd('Wiederholen')
  assert.equal(await opacityPercent.inputValue(), '34.5')
  await rotation.press('ArrowRight')
  assert.equal(await degrees.inputValue(), '0.1')
  await degrees.fill('-17.4')
  await degrees.press('Enter')
  assert.equal(await rotation.inputValue(), '-17.4')
  await control('mirrorX').click()
  assert.equal(await control('mirrorX').getAttribute('aria-pressed'), 'true')
  await control('mirrorY').click()
  assert.equal(await control('mirrorY').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.q-menu').count(), 0)
  assert.match(
    await q('.drawing .selected-mark').getAttribute('transform'),
    /rotate\(-17.4\) scale\(-1 -1\)/,
  )
  await control('mirrorY').click()
  await shot('layers')
  if (process.env.SHOTS) {
    const { x, y, width, height } = await q('.app-ribbon .inline-look').boundingBox()
    await page.screenshot({
      clip: { x: x - 6, y: y - 2, width: width + 12, height: height + 4 },
      path: path.join(process.env.SHOTS, 'bildregler.png'),
    })
  }
  await cmd('Ebene sperren')
  assert.ok(await opacity.isDisabled())
  assert.ok(await opacityPercent.isDisabled())
  assert.ok(await scale.isDisabled())
  assert.ok(await percent.isDisabled())
  assert.ok(await control('mirrorY').isDisabled())
  await cmd('Ebene entsperren')
  await q('.ribbon-scroll').evaluate((el) => (el.scrollLeft = 0))
  await page.setViewportSize({ width: 580, height: 680 })
  const lastButton = await control('reset-look').boundingBox()
  assert.ok(lastButton.x + lastButton.width < 558)
  await shot('narrow')
  await page.setViewportSize({ width: 1280, height: 840 })
  await q('.drawing').scrollIntoViewIfNeeded()
  const canvas = await q('.drawing').boundingBox()
  await page.mouse.click(canvas.x + (426 * canvas.width) / 1280, canvas.y + (330 * canvas.height) / 720)
  assert.match(await q('.ribbon-context').innerText(), /Mio/)
  assert.notEqual(await percent.inputValue(), '82.5')
  assert.equal(await opacity.inputValue(), '100')
  assert.equal(await opacityPercent.inputValue(), '100')
  assert.equal(await degrees.inputValue(), '0')
  assert.equal(await control('mirrorX').getAttribute('aria-pressed'), 'false')
  await lea()
  assert.equal(await opacityPercent.inputValue(), '34.5')
  await control('reset-look').click()
  assert.equal(await opacityPercent.inputValue(), '100')
  assert.equal(await degrees.inputValue(), '0')
  assert.equal(await percent.inputValue(), '100')
  await cmd('Rückgängig')
  assert.equal(await degrees.inputValue(), '-17.4')
  assert.equal(await opacityPercent.inputValue(), '34.5')
  assert.equal(await percent.inputValue(), '82.5')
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
  const look = saved.scenes[0].marks.at(-1).layer
  assert.equal(look.rotation, -17.4)
  assert.equal(look.placement.scale, 0.825)
  assert.equal(look.opacity, 0.345)
  assert.equal(look.mirrorX, true)
  assert.equal(look.mirrorY, false)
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
    'Inline size and percentage, opacity, rotation, mirrors, selection, ribbon persistence and contexts, four layer commands, undo, save, menu bounds and scrolling OK',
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
