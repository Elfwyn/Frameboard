import { createVideoFixture } from './fixture.mjs'
import { checkPlayback } from './checkPlayback.mjs'
import { checkChapters } from './checkChapters.mjs'
import { checkTransport } from './checkTransport.mjs'
import { startBrowser } from '../../support/browser.mjs'
import assert from 'node:assert/strict'
import { rm, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const { dir, name, file, read, ff, png } = await createVideoFixture()
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5395 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(7500)
await page.addInitScript(() => {
  const start = AudioBufferSourceNode.prototype.start
  /**
   * Record source playback and delegate to the native implementation.
   * @param args - Audio start arguments.
   * @returns The native call result.
   */
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.getChannelData(0).some((sample) => Math.abs(sample) > 0.001))
      window.startedClipSound = true
    return start.apply(this, args)
  }
})
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 200))
})
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const find = (s) => page.locator(s)
/**
 * Wait for the board to be saved.
 * @returns A promise for save completion.
 */
const status = () => find('.status').filter({ hasText: 'Gespeichert' }).waitFor()
/**
 * Provide a test film to the file picker.
 * @param button - Button to activate.
 * @param src - Source file path.
 * @returns A promise that resolves on completion.
 */
const pick = async (button, src = file) => {
  const wait = page.waitForEvent('filechooser')
  await button.click()
  await (await wait).setFiles(src)
}
/**
 * Assert the current frame number.
 * @param n - Expected one-based frame.
 * @returns A promise that resolves on completion.
 */
const expectFrame = async (n) => {
  await page.waitForFunction(
    (n) =>
      Number(document.querySelector('.frame-number')?.value) === n &&
      document.querySelector('.clip-preview img[data-loaded="true"]')?.naturalWidth > 0,
    n,
  )
}
/**
 * Simulate a keyboard shortcut.
 * @param k - Keyboard key or shortcut.
 * @returns A promise for the key press.
 */
const key = (k) => page.keyboard.press(k)
/**
 * Save a screenshot when capture is enabled.
 * @param label - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (label) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await status()
  await find('.switch-view').click()
  await pick(find('.video-add'))
  await expectFrame(1)
  await find('.clip-preview img').hover()
  await page.mouse.wheel(0, 100)
  await expectFrame(2)
  await page.mouse.wheel(0, -100)
  await expectFrame(1)
  await key('Shift+ArrowRight')
  await expectFrame(11)
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const first = (await read()).gallery[0]
  assert.deepEqual(first.video, {
    file: name,
    bytes: (await stat(file)).size,
    frame: 11,
    timeUs: 400000,
  })
  assert.deepEqual(await readFile(path.join(dir, 'images', first.image)), png(10))
  console.log('Framegenauer PNG-Vergleich, Mausrad und Quelle OK')
  const play = find('.clip-play')
  /**
   * Read the scrubber position.
   * @returns A promise resolving to the displayed frame number.
   */
  const frameNumber = async () => Number(await find('.frame-number').inputValue())
  await play.click()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 27)
  await play.click()
  const paused = await frameNumber()
  assert(paused > 27 && paused < 70)
  await page.waitForTimeout(220)
  assert.equal(await frameNumber(), paused)
  await key('KeyK')
  await page.waitForFunction(
    (n) => Number(document.querySelector('.frame-number').value) > n + 2,
    paused,
  )
  await find('.clip-preview').click()
  assert.equal(await play.getAttribute('aria-pressed'), 'false')
  await key('KeyK')
  await page.mouse.wheel(0, 100)
  await page.waitForFunction(
    () => document.querySelector('.clip-play')?.getAttribute('aria-pressed') === 'false',
  )
  console.log('Play/Pause ab gewähltem Bild, Weiter ab Pause und Mausrad OK')
  const box = await find('.clip-seek input').boundingBox()
  await page.mouse.move(box.x + 10, box.y + 13)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.72, box.y + 13, { steps: 10 })
  await page.mouse.up()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 50)
  await find('.clip-time').fill('00:00:02.080000')
  await key('Enter')
  await expectFrame(47)
  await key('ArrowRight')
  await expectFrame(48)
  assert.equal(await find('.clip-time').inputValue(), '00:00:02.160000')
  await find('.filmstrip button').nth(3).click()
  await expectFrame(47)
  await shot('video-scrub')
  await find('.grab').click()
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const second = (await read()).gallery[1]
  await checkTransport({
    second,
    dir,
    png,
    key,
    expectFrame,
    find,
    status,
    page,
    shot,
    pick,
    ff,
    play,
    read,
  })
  const { chapter } = await checkChapters({
    dir,
    ff,
    file,
    pick,
    find,
    page,
    shot,
    expectFrame,
    key,
    status,
    read,
    png,
  })
  await checkPlayback({
    find,
    page,
    status,
    read,
    chapter,
    second,
    pick,
    expectFrame,
    key,
    play,
    frameNumber,
    dir,
    png,
    errors,
    shot,
  })
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-800))
  await shot('video-error')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
