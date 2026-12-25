import { locale, ui } from '../tools/release/capture-locale.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import '../tools/release/ensemble.mjs'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-overlap-'))
const file = path.join(dir, 'board.json')
const { board, assets } = JSON.parse(
  await readFile('output/release/Zehn Ebenen.frameboard.json', 'utf8'),
)
board.title = 'Drei am Gleis'
board.scenes[0].title = 'Drei Reisende'
board.scenes[0].action = 'Die Reisenden warten auf den Zug.'
board.scenes[0].direction = 'Wer steht vorn? Ziehe eine Figur in der Ebenenliste nach oben.'
board.scenes[0].effects = ''
board.scenes[0].marks = []
await mkdir(path.join(dir, 'images'))
for (const [image, data] of Object.entries(assets))
  await writeFile(path.join(dir, 'images', image), Buffer.from(data.split(',')[1], 'base64'))
await writeFile(file, JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5473, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale, viewport: { width: 1370, height: 910 } })
page.setDefaultTimeout(3800)
const q = (s) => page.locator(s).first()
const click = (s) => q(s).click()
const key = (k) => page.keyboard.press(k)

const shot = async (n) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') })
  }
}
const draw = async (dx, dy = 0) => {
  const r = await q('.drawing').boundingBox()
  const x = r.x + r.width * 0.5,
    y = r.y + r.height * 0.48
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx * r.width, y + dy * r.height, { steps: 10 })
  await page.mouse.up()
}
const knob = '.drawing [data-handle=rotate]'
const center = async (selector) => {
  const r = await q(selector).boundingBox()
  return [r.x + r.width / 2, r.y + r.height / 2]
}
async function turn(delta, snap = false) {
  const [x, y] = await center('.motif-box')
  const [u, v] = await center(knob)
  const angle = Math.atan2(v - y, u - x)
  const radius = Math.hypot(u - x, v - y)
  await page.mouse.move(u, v)
  if (snap) await page.keyboard.down('Shift')
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) {
    const a = angle + (((delta * Math.PI) / 180) * i) / 10
    await page.mouse.move(x + radius * Math.cos(a), y + radius * Math.sin(a))
  }
  await q('.turn-angle').waitFor()
  const degrees = Number((await q('.turn-angle').innerText()).replace(',', '.').replace('°', ''))
  if (!snap) await shot('rotation')
  await page.mouse.up()
  if (snap) await page.keyboard.up('Shift')
  const [cx, cy] = await center('.motif-box')
  assert.ok(Math.hypot(cx - x, cy - y) < 1, 'rotation moved the center')
  return degrees
}
const insert = async (name) => {
  await click('.cutout-add')
  await q('.cutout-picker').waitFor()
  if (name === 'Mio') await shot('picker')
  await page
    .locator('.cutout-choice')
    .filter({ hasText: new RegExp('^' + name) })
    .locator('.quick-wand')
    .click()
  await q('.wand-stage canvas').waitFor()
  // Transparent artwork starts selected, including detached details.
  await click('.apply-region')
  await q('.wand-stage').waitFor({ state: 'detached' })
  await q('.motif-box').waitFor()
  await q('.cutout-picker').waitFor({ state: 'detached' })
  assert.equal(await page.locator('[data-handle=scale]').count(), 4)
}
const levels = page.locator('.level')
const row = (name) => levels.filter({ hasText: name }).first()
const read = async () => JSON.parse(await readFile(file, 'utf8')).scenes[0]
const save = async () => {
  await click('.done')
  await q('.editor').waitFor({ state: 'detached' })
  await page.locator('.status').filter({ hasText: ui.saved }).first().waitFor()
}
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.goto(server.resolvedUrls.local[0])
  await click('.frame')
  await click('.layers-tab')
  await click('.cutout-add')
  await click('.quick-trace')
  await q('.trace-source').waitFor()
  await q('.cutout-picker').waitFor({ state: 'detached' })
  await key('Escape')
  await q('.trace-source').waitFor({ state: 'detached' })
  await insert('Mio')
  await draw(-0.05)
  await insert('Lea')
  await draw(0.04)
  await insert('Emil')
  await shot('overlap')
  const artwork = () =>
    page
      .locator('.drawing [data-artwork] image')
      .evaluateAll((imgs) => imgs.map((img) => img.getAttribute('href').length))
  const start = await artwork()
  assert.equal(new Set(start).size, 3)
  await row('Mio').locator('.grip').hover()
  const grip = await row('Mio').locator('.grip').boundingBox()
  await page.mouse.move(grip.x + 9, grip.y + 9)
  await page.mouse.down()
  const targetBox = await levels.first().boundingBox()
  await page.mouse.move(targetBox.x + 45, targetBox.y + 20, { steps: 12 })
  await q('.level.destination').waitFor()
  await key('Escape')
  await page.mouse.up()
  assert.deepEqual(await artwork(), start)
  await row('Mio').locator('.grip').dragTo(levels.first())
  assert.match(await levels.first().innerText(), /Mio/)
  assert.deepEqual(await artwork(), [start[1], start[2], start[0]])
  await click('.lower')
  assert.equal(await levels.nth(1).locator('.name button').innerText(), 'Mio')
  await click('.raise')
  await key('Control+z')
  assert.match(await levels.nth(1).innerText(), /Mio/)
  await key('Control+y')
  await row('Mio').locator('.grip').press('Alt+ArrowDown')
  assert.match(await levels.nth(1).innerText(), /Mio/)
  await row('Mio').locator('.name button').click()
  const before = await q('.motif-box').boundingBox()
  await draw(-0.09)
  assert.match(await q('.level.current').innerText(), /Mio/)
  const after = await q('.motif-box').boundingBox()
  assert.ok(after.x < before.x - 40)
  assert.ok(Math.abs(after.width - before.width) < 1)
  const corner = await q('[data-handle=scale]').boundingBox()
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2)
  await page.mouse.down()
  await page.mouse.move(corner.x + 28, corner.y + 55, { steps: 6 })
  await page.mouse.up()
  assert.ok((await q('.motif-box').boundingBox()).height < after.height - 50)
  await click('.toggle-contour')
  assert.ok((await page.locator('[data-handle]').count()) > 10)
  assert.equal(await page.locator(knob).count(), 0)
  await click('.toggle-contour')
  await click('.refine')
  await q('.wand-stage canvas').waitFor()
  await key('Escape')
  await q('.wand-stage').waitFor({ state: 'detached' })
  await row('Lea').locator('.name button').click()
  await draw(0.085)
  await shot('arranged')
  await click('.cutout-add')
  assert.match(await q('.cutout-choice').innerText(), new RegExp(ui.selectedLayer + ' · Lea'))
  await key('Escape')
  await q('.cutout-picker').waitFor({ state: 'detached' })
  await key('r')
  await q('.player .film').waitFor()
  if (process.env.SHOTS)
    await q('.player .film').screenshot({ path: path.join(process.env.SHOTS, 'drei.png') })
  await key('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await save()
  if (process.env.SHOTS) {
    const sample = JSON.parse(await readFile(file, 'utf8'))
    sample.gallery = sample.gallery.filter(
      (g) =>
        sample.scenes[0].marks.some((m) => m.layer.image === g.image) ||
        g.image === sample.scenes[0].image,
    )
    const used = Object.fromEntries(sample.gallery.map((g) => [g.image, assets[g.image]]))
    await writeFile(
      path.join(process.env.SHOTS, 'Drei am Gleis.frameboard.json'),
      JSON.stringify({ board: sample, assets: used }),
    )
  }
  await click('.frame')
  // Pick by visible silhouette without opening the layer panel or switching tools.
  assert.equal(await page.locator('.layers-open').count(), 0)
  const canvas = await q('.drawing').boundingBox()
  const point = (x, y) =>
    page.mouse.move(canvas.x + (x * canvas.width) / 1280, canvas.y + (y * canvas.height) / 720, {
      steps: 5,
    })
  const picked = async (x, y, id) => {
    await point(x, y)
    await page.mouse.down()
    await q('.drawing .selected-mark[data-mark="' + id + '"]').waitFor()
  }
  await picked(426, 330, 1) // Mio, first press starts a drag
  const origin = await q('.motif-box').boundingBox()
  await point(326, 330)
  await page.mouse.up()
  assert.ok(
    Math.abs((await q('.motif-box').boundingBox()).x - origin.x + (100 * canvas.width) / 1280) < 2,
  )
  await key('Control+z')
  await picked(830, 260, 0) // Lea
  await page.mouse.up()
  await picked(740, 330, 2) // Emil covers Lea, even with Lea selected
  await page.mouse.up()
  await picked(755, 145, 0) // Lea through an empty part of Emil's bounding box
  await page.mouse.up()
  assert.equal(await page.locator('.drawing [data-kind=pen]').count(), 0)
  const angle = await turn(23.4)
  assert.ok(Math.abs(angle - 23.4) < 0.4, 'free angle ' + angle)
  const artworkTransform = () =>
    q('.drawing g[data-pick="0"]').evaluate((el) =>
      el.parentElement.parentElement.getAttribute('transform'),
    )
  const rotated = await artworkTransform()
  assert.ok(rotated.includes('rotate(' + angle + ')'))
  await key('Control+z')
  assert.doesNotMatch(await artworkTransform(), /rotate\(/)
  await key('Control+y')
  assert.equal(await artworkTransform(), rotated)
  await key('Control+z')
  await key('p')
  await point(830, 260)
  await page.mouse.down()
  await point(830, 320)
  await page.mouse.up()
  assert.equal(await page.locator('.drawing [data-kind=pen]').count(), 1)
  await click('.cancel-edit')
  await click('.frame')
  await click('.layers-tab')
  await q('.scene-level .grip').dragTo(levels.first())
  await q('.drawing [data-artwork=base]').waitFor()
  assert.ok(await levels.first().evaluate((el) => el.classList.contains('scene-level')))
  // Once the opaque scene is above the cutouts, they cannot intercept a click.
  const visible = await q('.drawing').boundingBox()
  await page.mouse.click(visible.x + visible.width / 2, visible.y + visible.height / 2)
  assert.equal(await page.locator('.drawing .motif-box').count(), 0)
  await key('Control+z')
  await row('Mio').locator('.grip').dragTo(levels.last())
  assert.match(await levels.last().innerText(), /Mio/)
  await save()
  const saved = await read()
  assert.deepEqual(
    saved.marks.map((m) => m.type),
    ['mask', 'mask', 'mask'],
  )
  const m = saved.marks.find((m) => m.layer.image === 'person-9.png')
  assert.ok(m.layer.placement.scale < 1)
  assert.equal(saved.layerOrder.at(-1), m.layer.orderId)
  await page.reload()
  await click('.frame')
  await click('.layers-tab')
  assert.match(await levels.last().innerText(), /Mio/)
  await row('Mio').locator('.grip').dragTo(levels.first())
  await row('Mio').locator('.eye').click()
  assert.equal(await page.locator(knob).count(), 0)
  await row('Mio').locator('.eye').click()
  await q(knob).waitFor()
  await row('Mio').locator('.lock').click()
  assert.ok(await row('Mio').locator('.grip').isDisabled())
  assert.equal(await page.locator(knob).count(), 0)
  await click('.cancel-edit')
  await q('.editor').waitFor({ state: 'detached' })
  assert.deepEqual(await read(), saved)
  // A cutout carried into a later scene still has just one editable original.
  const more = JSON.parse(await readFile(file, 'utf8'))
  const lea = more.scenes[0].marks.find((m) => m.layer.image === 'person-7.png')
  const later = { ...more.scenes[0], id: 'later', marks: [], layerOrder: undefined }
  more.scenes.push(later)
  lea.layer.through = later.id
  await writeFile(file, JSON.stringify(more))
  await page.reload()
  await page.locator('.scene').last().locator('.frame').click()
  const second = await q('.drawing').boundingBox()
  const moveShared = (dx) =>
    page.mouse.move(
      second.x + ((830 + dx) * second.width) / 1280,
      second.y + (260 * second.height) / 720,
      { steps: 5 },
    )
  // Reorder only the projection on this row via the visible inherited figure.
  await moveShared(0)
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await click('.editor-menu [data-order=sendToBack]')
  await q('.drawing [data-artwork=base]').waitFor()
  await q('.editor-menu').waitFor({ state: 'detached' })
  await key('Control+z')
  await q('.drawing [data-artwork=base]').waitFor({ state: 'detached' })
  await moveShared(0)
  await page.mouse.down()
  await moveShared(-100)
  await page.mouse.up()
  await q('.motif-box').waitFor()
  await click('.layers-tab')
  assert.match(await q('.inherited.current').innerText(), /Lea/)
  await key('Control+z')
  await key('Control+y')
  await row('Lea').locator('.name button').click()
  await q('.motif-box').waitFor()
  assert.equal(await turn(-26, true), -30)
  await key('Control+F1')
  await q('.inline-look .degrees').waitFor()
  assert.equal(await turn(-165, true), 165)
  await key('Control+z')
  assert.equal(await q('.inline-look .degrees').inputValue(), '-30')
  await key('Control+y')
  const opacity = q('.inline-look .image-opacity')
  assert.equal(await q('.inline-look .degrees').inputValue(), '165')
  const percent = q('.inline-look .scale-percent')
  const initial = Number(await percent.inputValue())
  await q('.drawing').hover()
  await page.keyboard.down('Alt')
  await page.mouse.wheel(0, 100)
  await page.keyboard.up('Alt')
  await page.waitForFunction(
    (before) => document.querySelector('.inline-look .scale-percent').valueAsNumber < before,
    initial,
  )
  await key('Control+z')
  assert.equal(Number(await percent.inputValue()), initial)
  await percent.fill('70')
  await percent.press('Enter')
  await opacity.press('ArrowLeft')
  assert.equal(await opacity.inputValue(), '99')
  await key('Control+z')
  assert.equal(await opacity.inputValue(), '100')
  await key('Control+y')
  assert.equal(await opacity.inputValue(), '99')
  await save()
  const updated = JSON.parse(await readFile(file, 'utf8'))
  const moved = updated.scenes[0].marks.find((m) => m.layer.image === 'person-7.png')
  const centerX = (mark) => {
    const xs = mark.points.map(([x]) => x)
    return (Math.min(...xs) + Math.max(...xs)) / 2
  }
  assert.ok(Math.abs(centerX(moved) - centerX(lea) + 100) < 2)
  assert.equal(moved.layer.placement.scale, 0.7)
  assert.equal(moved.layer.through, later.id)
  assert.equal(moved.layer.rotation, 165)
  assert.equal(moved.layer.opacity, 0.99)
  assert.deepEqual(updated.scenes.at(-1).marks, [])
  assert.deepEqual(errors, [])
  console.log(
    'Direct picking, rotating, snapping, undo, shared cutouts, dragging, pen override, overlapping cutouts, quick extraction, scale, contour, layer depth, reload and cancel OK',
  )
} catch (e) {
  await shot('overlap-fail')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
