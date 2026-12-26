import { startBrowser } from '../support/browser.mjs'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-draft-'))
const file = path.join(dir, 'board.json')
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
board.gallery = []
board.scenes = board.scenes.slice(0, 1)
board.scenes[0].marks = []
board.scenes[0].image = 'test.png'
await mkdir(path.join(dir, 'images'))
await writeFile(path.join(dir, 'images', 'test.png'), await readFile('src-tauri/icons/icon.png'))
const original = JSON.stringify(board)
await writeFile(file, original)
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5465, host: '127.0.0.1' })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1380, height: 940 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s)
const drawing = q('.drawing')
const strokes = q('.drawing [data-mark]')
/**
 * Draw a stroke across the test canvas.
 * @param y - Vertical position.
 * @returns A promise that resolves on completion.
 */
async function stroke(y) {
  const r = await drawing.boundingBox()
  await page.mouse.move(r.x + 50, r.y + y)
  await page.mouse.down()
  await page.mouse.move(r.x + 250, r.y + y + 25, { steps: 10 })
  await page.mouse.up()
}
/**
 * Verify that the persisted board was not modified.
 * @returns A promise that resolves on completion.
 */
async function unchanged() {
  await q('.editor').waitFor({ state: 'detached' })
  assert.equal(await q('.scene [data-mark]').count(), 0)
  assert.equal(await readFile(file, 'utf8'), original)
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await q('.frame').click()
  await drawing.waitFor()
  await stroke(80)
  await stroke(120)
  await stroke(160)
  assert.equal(await strokes.count(), 3)
  assert.equal(await q('.scene [data-mark]').count(), 0)
  await q('.step-back').click()
  assert.equal(await strokes.count(), 2)
  await page.keyboard.press('Control+z')
  assert.equal(await strokes.count(), 1)
  await q('.step-forward').click()
  assert.equal(await strokes.count(), 2)
  await page.keyboard.press('Control+Shift+z')
  assert.equal(await strokes.count(), 3)
  await q('.step-back').click()
  await stroke(220)
  assert.equal(await q('.step-forward').isDisabled(), true)
  await page.keyboard.press('Enter')
  assert.equal(await strokes.count(), 3)
  await page.keyboard.press('r')
  await q('.player').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await q('.cancel-edit').click()
  await unchanged()
  await q('.frame').click()
  await drawing.waitFor()
  await stroke(100)
  await page.keyboard.press('Escape')
  if (await drawing.isVisible()) await page.keyboard.press('Escape')
  await unchanged()
  await q('.frame').click()
  await drawing.click({ button: 'right' })
  await q('.adjust-image').click()
  await q('.mirrorY').click()
  await q('.image-rotation').fill('26')
  await page.mouse.click(5, 5)
  await q('.q-menu').first().waitFor({ state: 'detached' })
  await q('.step-back').click()
  assert.match(await q('.drawing img').evaluate((el) => el.style.transform), /rotate\(0deg\)/)
  await page.keyboard.press('Control+y')
  assert.match(await q('.drawing img').evaluate((el) => el.style.transform), /rotate\(26deg\)/)
  assert.equal(await readFile(file, 'utf8'), original)
  await q('.done').click()
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  const saved = JSON.parse(await readFile(file, 'utf8'))
  assert.deepEqual(saved.scenes[0].look, { rotation: 26, mirrorY: true })
  assert.deepEqual(errors, [])
  console.log('Isolated draft, undo, redo, branch, preview, discard, Escape and explicit save OK')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
