import { createOverlapFixture } from './fixture.mjs'
import { checkInheritance } from './checkInheritance.mjs'
import { checkPicking } from './checkPicking.mjs'
import { locale, ui } from '../../../tools/release/capture/capture-locale.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { readFile, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

const { dir, file, assets } = await createOverlapFixture()
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5473, host: '127.0.0.1' })
const page = await browser.newPage({ locale, viewport: { width: 1370, height: 910 } })
page.setDefaultTimeout(3800)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s).first()
/**
 * Click the matching test control.
 * @param s - Control text or selector.
 * @returns A promise for the click.
 */
const click = (s) => q(s).click()
/**
 * Simulate a keyboard shortcut.
 * @param k - Keyboard key or shortcut.
 * @returns A promise for the key press.
 */
const key = (k) => page.keyboard.press(k)

/**
 * Save a screenshot when capture is enabled.
 * @param n - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (n) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') })
  }
}
/**
 * Drag a selected figure across the drawing.
 * @param dx - Horizontal displacement.
 * @param dy - Vertical displacement.
 * @returns A promise that resolves on completion.
 */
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
/**
 * Find the center of a rendered element.
 * @param selector - CSS selector.
 * @returns A promise resolving to its center coordinates.
 */
const center = async (selector) => {
  const r = await q(selector).boundingBox()
  return [r.x + r.width / 2, r.y + r.height / 2]
}
/**
 * Rotate a motif and check its pivot.
 * @param delta - Rotation in degrees.
 * @param snap - Whether to snap the angle.
 * @returns A promise resolving to the displayed angle.
 */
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
/**
 * Add a named gallery figure to the scene.
 * @param name - Gallery title.
 * @returns A promise that resolves on completion.
 */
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
/**
 * Locate a named layer.
 * @param name - Layer title.
 * @returns The first matching layer row.
 */
const row = (name) => levels.filter({ hasText: name }).first()
/**
 * Read the edited scene after saving.
 * @returns A promise resolving to the first scene.
 */
const read = async () => JSON.parse(await readFile(file, 'utf8')).scenes[0]
/**
 * Commit the editor draft and wait for persistence.
 * @returns A promise that resolves on completion.
 */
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
  /**
   * Read the visible artwork stack.
   * @returns A promise for the rendered stack.
   */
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
  await checkPicking({ page, q, key, turn, click, levels, row, save, read, knob })
  await checkInheritance({ file, page, q, click, key, row, turn, save, errors, shot })
} catch (e) {
  await shot('overlap-fail')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
