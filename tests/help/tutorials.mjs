import { locale, ui } from '../../tools/release/capture/capture-locale.mjs'
import { startBrowser } from '../support/browser.mjs'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

// Follow the printed tutorials using the actual files included with the app.
const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-tutorial-'))
const examples = process.env.EXAMPLES || 'tmp/pdfs/Beispiele'
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
await mkdir(path.join(dir, 'images'))
for (const s of board.scenes)
  await copyFile('storyboard/images/' + s.image, path.join(dir, 'images', s.image))
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5428, open: false })
const page = await browser.newPage({
  locale,
  viewport: { width: 1366, height: 900 },
  deviceScaleFactor: 1.35,
})
page.setDefaultTimeout(7500)
/**
 * Locate a test element.
 * @param selector - CSS selector.
 * @returns The matching locator.
 */
const q = (selector) => page.locator(selector).first()
/**
 * Simulate a keyboard shortcut.
 * @param k - Keyboard key or shortcut.
 * @returns A promise for the key press.
 */
const key = (k) => page.keyboard.press(k)
/**
 * Click the matching test control.
 * @param label - Control text or selector.
 * @returns A promise for the click.
 */
const click = (label) => page.getByText(label).first().click()
/**
 * Choose a tutorial command by label.
 * @param label - Display label.
 * @returns A promise that resolves on completion.
 */
const menu = async (label) => {
  await q('.brand').click()
  await click(label)
}
/**
 * Supply example files to a picker.
 * @param action - Requested action.
 * @param names - Fixture file names.
 * @returns A promise that resolves on completion.
 */
const choose = async (action, names) => {
  const [dialog] = await Promise.all([page.waitForEvent('filechooser'), action()])
  await dialog.setFiles(names.map((name) => path.join(examples, name)))
}
/**
 * Save a screenshot when capture is enabled.
 * @param name - Screenshot name.
 * @param target - Optional capture target.
 * @returns A promise that resolves on completion.
 */
const shot = async (name, target = page) => {
  if (!process.env.SHOTS) return
  await page.waitForTimeout(410)
  await target.screenshot({ path: path.join(process.env.SHOTS, name + '.png'), animations: 'disabled' })
}
/**
 * Export through a visible tutorial command.
 * @param label - Display label.
 * @returns A promise resolving to the captured download.
 */
const download = async (label) => {
  const [file] = await Promise.all([page.waitForEvent('download'), menu(label)])
  return readFile(await file.path())
}
/**
 * Save a tutorial edit.
 * @returns A promise for completion.
 */
const save = () =>
  q('.status')
    .filter({ hasText: new RegExp(ui.saved + '$') })
    .waitFor()
/**
 * Read the portable project produced by the tutorial.
 * @returns A promise resolving to the exported project.
 */
const exported = async () => JSON.parse(await download(ui.exportProject))
try {
  await page.goto(server.resolvedUrls.local[0])
  await save()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('.scene').count(), 4)
  await menu(ui.newBoard)
  await page.getByRole('button', { name: ui.create }).click()
  await q('.frame .empty').waitFor()
  await q('.title-sizer input').fill('Am Bahnsteig')
  await key('Enter')
  await save()
  await shot('tutorial-start')
  await q('.switch-view').click()
  await choose(() => q('.image-add').click(), ['Bahnsteig.webp', 'Zug.webp'])
  await page.locator('.sheet-image').nth(1).waitFor()
  /**
   * Add a named gallery figure to the scene.
   * @param name - Gallery title.
   * @returns A promise that resolves on completion.
   */
  const insert = async (name) => {
    const titles = await page
      .locator('.concept .caption input')
      .evaluateAll((nodes) => nodes.map((n) => n.value))
    const i = titles.findIndex((t) => t.startsWith(name))
    assert.ok(i >= 0, titles.join(', '))
    await page
      .locator('.sheet-image')
      .nth(i)
      .click({ button: 'right', position: { x: 130, y: 92 } })
  }
  await insert('Bahnsteig')
  await click(ui.replaceConcept)
  await page
    .getByText('01 · ' + ui.untitled)
    .first()
    .waitFor()
  await shot('tutorial-gallery')
  await click('01 · ' + ui.untitled)
  await q('.scene .frame img').waitFor()
  assert.equal(await page.locator('.scene').count(), 1)
  await q('.switch-view').click()
  await insert('Zug')
  await click(ui.placeConcept)
  await page.locator('.scene .frame img').nth(1).waitFor()
  assert.equal(await page.locator('.scene').count(), 2)
  await choose(() => menu(ui.loadTrack), ['Taktspur.mp3'])
  await q('.trackbar input').waitFor()
  await save()
  await shot('tutorial-two')
  await q('.num').click()
  await click(ui.playFrom)
  await q('.player').waitFor()
  await key('Escape')
  await q('.player').waitFor({ state: 'hidden' })
  assert.equal((await download(ui.pdf)).subarray(0, 4).toString(), '%PDF')
  const first = await exported()
  assert.deepEqual(
    first.board.scenes.map((s) => s.duration),
    [3, 3],
  )
  assert.equal(first.board.track.label, 'Taktspur.mp3')
  assert.equal(Object.keys(first.assets).length, 3)
  console.log('Tutorial 1 OK')
  await q('.open-rhythm').click()
  await q('.wave').waitFor()
  await page.waitForTimeout(400)
  const wave = await q('.wave').boundingBox()
  await page.mouse.move(wave.x + (wave.width * 3) / 18, wave.y + wave.height / 2)
  await key('m')
  /**
   * Read the marker position from the rhythm readout.
   * @returns A promise resolving to the marker time in seconds.
   */
  const marker = async () => Number((await q('.readout').innerText()).split(' ')[0].replace(',', '.'))
  const offset = Math.round((3 - (await marker())) * 100)
  assert.ok(Math.abs(offset) < 5, offset.toString())
  for (let i = 0; i < Math.abs(offset); i++) await key(offset < 0 ? 'ArrowLeft' : 'ArrowRight')
  assert.equal(await marker(), 3)
  assert.ok(await q('.align').isDisabled())
  for (let i = 0; i < 5; i++) await key('Shift+ArrowRight')
  assert.equal(await marker(), 3.5)
  assert.ok(await q('.align').isEnabled())
  await page.mouse.move(1, 1)
  await shot('tutorial-cut')
  await q('.align').click()
  await q('.q-dialog').getByRole('button', { name: ui.alignMarks, exact: true }).click()
  await q('.q-dialog').waitFor({ state: 'hidden' })
  await key('Escape')
  await q('.rhythm').waitFor({ state: 'hidden' })
  await save()
  const second = await exported()
  assert.deepEqual(
    second.board.scenes.map((s) => s.duration),
    [3.5, 2.5],
  )
  console.log('Tutorial 2 OK')
  await q('.frame').click()
  await q('.drawing img').waitFor()
  const box = await q('.artwork').boundingBox()
  await page.keyboard.down('Control')
  await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.12)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * 0.55, { steps: 10 })
  await page.mouse.up()
  await page.keyboard.up('Control')
  await page.mouse.move(1, 1)
  await shot('tutorial-camera', q('.drawing'))
  await key('r')
  await q('.player').waitFor()
  await key('Escape')
  await q('.player').waitFor({ state: 'hidden' })
  await q('.done').click()
  await save()
  await page.reload()
  await save()
  const final = await exported()
  assert.deepEqual(
    final.board.scenes[0].marks.map((m) => m.type),
    ['zoom'],
  )
  assert.deepEqual(
    final.board.scenes.map((s) => s.duration),
    [3.5, 2.5],
  )
  console.log('Tutorial 3 OK')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
