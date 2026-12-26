import { locale, ui } from '../../tools/release/capture/capture-locale.mjs'
import { startBrowser } from '../support/browser.mjs'
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import '../../tools/release/examples/ensemble.mjs'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-layers-'))
await mkdir(path.join(dir, 'images'))
const boardFile = path.join(dir, 'board.json')
const demo = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
demo.scenes.forEach((s) => (s.image = ''))
demo.gallery = []
await writeFile(boardFile, JSON.stringify(demo))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5421 })
const page = await browser.newPage({
  locale,
  viewport: { width: 1480, height: 1010 },
  deviceScaleFactor: 1.35,
})
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
page.setDefaultTimeout(5000)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s).first()
const rows = page.locator('.level')
const top = rows.first()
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
 * @param name - Screenshot name.
 * @param selector - Optional capture target.
 * @returns A promise that resolves on completion.
 */
const shot = async (name, selector) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await q(selector).screenshot({ path: path.join(process.env.SHOTS, name + '.png') })
  }
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await q('input[accept=".json"]').setInputFiles('output/release/Zehn Ebenen.frameboard.json')
  await page.getByRole('button', { name: ui.open, exact: true }).click()
  await q('.frame img').waitFor()
  await click('.frame')
  await click('.layers-tab')
  await rows.nth(9).waitFor()
  await rows.nth(2).locator('.name button').click()
  await shot('ebenen', '.editor')
  await shot('liste', '.layer-panel')
  assert.equal(await top.locator('.name button').innerText(), 'Mio')
  await top.locator('.name button').dblclick()
  await top.locator('input').fill('Reisende')
  await key('Enter')
  assert.equal(await top.locator('.name button').innerText(), 'Reisende')
  await top.locator('.eye').click()
  assert.equal(await page.locator('.drawing [data-layer]').count(), 9)
  await key('Control+z')
  assert.equal(await page.locator('.drawing [data-layer]').count(), 10)
  await top.locator('.lock').click()
  await key('Delete')
  assert.equal(await rows.count(), 11)
  assert.equal(await rows.last().locator('img').count(), 1)
  assert.equal(await page.locator('.level:not(.scene-level)').count(), 10)
  await top.locator('.lock').click()
  await top.locator('.grip').dragTo(rows.nth(4))
  assert.equal(await rows.nth(4).locator('.name button').innerText(), 'Reisende')
  await top.locator('.name').click({ button: 'right' })
  await q('.layer-fields').waitFor()
  await q('.layer-entry').selectOption('popIn')
  await key('Escape')
  await q('.layer-fields').waitFor({ state: 'detached' })
  await top.locator('.lock').click()
  await click('.done')
  await page.locator('.status').filter({ hasText: ui.saved }).first().waitFor()
  /**
   * Read drawing marks after saving.
   * @returns A promise resolving to the first scene's marks.
   */
  const read = async () => JSON.parse(await readFile(boardFile, 'utf8')).scenes[0].marks
  await page.waitForTimeout(430)
  const marks = await read()
  assert.equal(marks[5].layer.name, 'Reisende')
  assert.ok(marks[9].layer.locked)
  assert.equal(marks[9].layer.entry, 'popIn')
  await page.reload()
  await click('.frame')
  await click('.layers-tab')
  assert.equal(await top.locator('.grip').isDisabled(), true)
  await key('r')
  await q('.player').waitFor()
  await page.waitForTimeout(4200)
  await key('Space')
  assert.equal(await page.locator('.player [data-layer]').count(), 10)
  await shot('gruppe', '.player .film')
  assert.deepEqual(errors, [])
  console.log('10 layers, rename, visibility, undo, lock, drag, context menu, save, reopen, preview OK')
} catch (err) {
  console.error((await page.locator('body').innerText()).slice(-450))
  await shot('test-failed', 'body')
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
