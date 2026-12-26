import { checkRhythmCuts } from './checkRhythmCuts.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const dir = await mkdtemp(path.join(tmpdir(), 'rhythm-'))
process.env.FRAMEBOARD_DIR = dir
await mkdir(path.join(dir, 'audio'))
await mkdir(path.join(dir, 'images'))
const song = 'beat.wav'
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-f',
  'lavfi',
  '-i',
  'aevalsrc=0.8*sin(2*PI*440*t)*exp(-80*mod(t\\,0.5)):s=44100:d=12',
  path.join(dir, 'audio', song),
])
const file = path.join(dir, 'board.json')
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(file, 'utf8'))
const pixel =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4////fwAJ+wP9KobjigAAAABJRU5ErkJggg=='
await writeFile(path.join(dir, 'images', 'x.png'), Buffer.from(pixel, 'base64'))
const original = {
  title: 'Beats',
  track: { label: song, file: song },
  offset: 0,
  scenes: [1, 2].map((n) => ({
    id: 's' + n,
    image: 'x.png',
    title: 'Scene ' + n,
    action: 'Action',
    direction: '',
    acting: '',
    mood: '',
    lighting: '',
    effects: '',
    music: '',
    lyrics: 'Line ' + n,
    shot: '',
    camera: 'Statisch',
    sound: '',
    dialogue: 'Text',
    duration: 6,
    transition: 'Überblendung',
    transitionDuration: 0.3,
    marks: [],
  })),
  gallery: [
    {
      id: 'one',
      image: 'x.png',
      title: 'A',
      video: { file: 'test.mkv', bytes: 123, frame: 1, timeUs: 0 },
    },
  ],
}
await writeFile(file, JSON.stringify(original))
const { browser, server } = await startBrowser({ port: 5398, host: '127.0.0.1' })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1280, height: 840 } })
page.setDefaultTimeout(7500)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const wave = page.locator('.wave')
const markers = page.locator('.wave .marker')
const dialog = page.locator('.q-dialog')
/**
 * Wait for persistence and read the board.
 * @returns A promise resolving to the saved storyboard.
 */
const saved = async () => {
  await page.locator('.mast small').filter({ hasText: 'Gespeichert' }).waitFor()
  return read()
}
/**
 * Accept the displayed change dialog.
 * @param label - Display label.
 * @returns A promise resolving to the click result.
 */
const confirm = async (label) => {
  await dialog.getByRole('button', { name: label, exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  return saved()
}
/**
 * Check help for a rhythm control.
 * @param target - Target element.
 * @param topic - Expected handbook topic.
 * @returns A promise that resolves on completion.
 */
const help = async (target, topic) => {
  await target.hover()
  await page.keyboard.press('F1')
  await page.locator('.handbook[open][data-topic="' + topic + '"]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.handbook[open]').waitFor({ state: 'hidden' })
}
/**
 * Read the track bar playhead.
 * @returns A promise for its time in seconds.
 */
const getTime = () => page.locator('.trackbar input').evaluate((n) => n.valueAsNumber)
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.open-rhythm').click()
  await wave.waitFor()
  await help(wave, 'rhythm')
  await help(page.locator('.bar.actions'), 'cuts')
  assert.match(await page.locator('.strip').first().getAttribute('title'), /^01 · Scene 1$/)
  const box = await wave.boundingBox()
  /**
   * Project a timestamp onto the waveform.
   * @param t - Elapsed time in seconds.
   * @returns The screen x coordinate.
   */
  const x = (t) => box.x + (box.width * t) / 12
  const y = box.y + 80
  await page.mouse.click(x(1), y, { button: 'right' })
  await page.mouse.click(x(1.5), y)
  assert.equal(await getTime(), 1)
  await page.mouse.down()
  await page.mouse.move(x(2), y)
  await page.mouse.up()
  assert.equal(await markers.count(), 0)
  await page.keyboard.press('m')
  await page.keyboard.press('m')
  assert.deepEqual((await saved()).track.markers, [2])
  await page.mouse.down()
  await page.mouse.move(x(3), y, { steps: 10 })
  await page.mouse.up()
  assert.deepEqual((await saved()).track.markers, [3])
  await page.keyboard.press('ArrowRight')
  assert.deepEqual((await saved()).track.markers, [3.01])
  await page.keyboard.press('Control+z')
  assert.deepEqual((await saved()).track.markers, [3])
  await page.keyboard.press('Control+z')
  assert.deepEqual((await saved()).track.markers, [2])
  await page.keyboard.press('Control+Shift+z')
  assert.deepEqual((await saved()).track.markers, [3])
  await page.mouse.move(x(4), y)
  await page.keyboard.press('r')
  await page.locator('.play[aria-label="Musik pausieren"]').waitFor()
  assert((await getTime()) >= 3.24 && (await getTime()) < 4)
  await page.locator('.play[aria-label="Musik abspielen"]').waitFor()
  assert.equal(await getTime(), 4)
  await page.mouse.move(x(3), y)
  const before = await markers.boundingBox()
  await page.mouse.wheel(0, -200)
  await page.waitForFunction(() => document.querySelector('.zoom').textContent !== '1×')
  assert(Math.abs((await markers.boundingBox()).x - before.x) < 2)
  await page.mouse.move(x(8), y)
  await page.mouse.down()
  await page.mouse.move(x(7), y, { steps: 5 })
  await page.mouse.up()
  assert(Math.abs((await markers.boundingBox()).x - before.x + box.width / 12) < 2)
  assert.equal(await getTime(), 4)
  assert.deepEqual((await saved()).track.markers, [3])
  await page.locator('.zoom').click()
  await page.mouse.click(x(6.25), y, { button: 'right' })
  await checkRhythmCuts({ saved, page, x, y, confirm, help, dialog, markers, errors })
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
