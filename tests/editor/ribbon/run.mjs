import { checkRibbonLayout } from './checkRibbonLayout.mjs'
import { checkRibbonCommands } from './checkRibbonCommands.mjs'
import { checkLayerTools } from './checkLayerTools.mjs'
import { locale, ui } from '../../../tools/release/capture/capture-locale.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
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
const { browser, server } = await startBrowser({ port: 5485, host: '127.0.0.1' })
const page = await browser.newPage({
  locale,
  viewport: { width: 1280, height: 840 },
  deviceScaleFactor: process.env.SHOTS ? 2 : 1,
})
page.setDefaultTimeout(4500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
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
 * Select a ribbon tab.
 * @param name - Tab name.
 * @returns The click promise.
 */
const tab = (name) => click('[data-tab=' + name + ']')
/**
 * Activate a named ribbon command.
 * @param label - Display label.
 * @returns The click promise.
 */
const cmd = (label) => click('.app-ribbon button[aria-label="' + label + '"]')
/**
 * Save a screenshot when capture is enabled.
 * @param n - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (n) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') })
}
/**
 * Verify a picker filter and close the dialog.
 * @param label - Display label.
 * @param pattern - Expected regular expression.
 * @returns A promise that resolves on completion.
 */
async function checkPicker(label, pattern) {
  const [dialog] = await Promise.all([page.waitForEvent('filechooser'), cmd(label)])
  assert.match(await dialog.element().getAttribute('accept'), pattern)
  await dialog.setFiles([])
}
/**
 * Toggle preview and return to the editor.
 * @returns A promise that resolves on completion.
 */
async function checkPreview() {
  await click('.ribbon-head .preview')
  await q('.player').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
}
/**
 * Inspect the rendered images in layer order.
 * @returns A promise resolving to source lengths in display order.
 */
async function art() {
  return q('.drawing').evaluate((el) =>
    [...el.querySelectorAll('g[data-pick] image')].map((img) => img.getAttribute('href').length),
  )
}
/**
 * Click the fixture figure at its known canvas position.
 * @param button - Button to activate.
 * @returns A promise that resolves on completion.
 */
async function lea(button = 'left') {
  const box = await q('.drawing').boundingBox()
  await page.mouse.click(box.x + (830 * box.width) / 1280, box.y + (260 * box.height) / 720, { button })
}
/**
 * Invoke a layer ordering action from the drawing menu.
 * @param action - Requested action.
 * @returns A promise that resolves on completion.
 */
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
  assert.equal(await page.locator('.topbar').count(), 0)
  await q('.ribbon-head .switch-view').waitFor()
  await shot('board')
  if (process.env.SHOTS)
    await q('.app-ribbon').screenshot({ path: path.join(process.env.SHOTS, 'menueband.png') })
  await cmd(ui.newScene)
  await tab('project')
  /**
   * Count visible board rows.
   * @returns A promise for the scene count.
   */
  const sceneCount = () => page.locator('.frame').count()
  assert.equal(await sceneCount(), 3)
  await click('.ribbon-head .step-back')
  assert.equal(await sceneCount(), 2)
  await click('.ribbon-head .step-forward')
  assert.equal(await sceneCount(), 3)
  await click('.ribbon-head .step-back')
  await shot('project')
  await checkPreview()
  await checkPicker(ui.openProject, /[.]json/)
  await page.setViewportSize({ width: 580, height: 680 })
  await q('.ribbon-select').selectOption('track')
  for (const selector of ['.switch-view', '.preview', '.status'])
    assert.ok(await q('.ribbon-head ' + selector + ' .q-icon').isVisible())
  await shot('compact')
  await checkPicker(ui.replaceTrack, /[.]mp3/)
  await page.setViewportSize({ width: 1280, height: 840 })
  await tab('project')
  await cmd(ui.language)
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
  await cmd(ui.undo)
  assert.deepEqual(await art(), [b, c, a])
  await lea()
  await q('.app-ribbon [data-order=backward]').waitFor()
  const { control, opacity, opacityPercent, degrees, scale, percent } = await checkLayerTools({
    q,
    cmd,
    page,
    shot,
  })
  await checkRibbonCommands({
    cmd,
    opacity,
    opacityPercent,
    scale,
    percent,
    control,
    q,
    page,
    shot,
    degrees,
    lea,
    click,
    art,
    b,
    a,
    c,
    tab,
  })
  await checkRibbonLayout({ click, cmd, q, page, dir, shot, tab, checkPreview, errors })
} catch (err) {
  await shot('fail')
  console.error(errors)
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
