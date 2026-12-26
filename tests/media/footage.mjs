import { startBrowser } from '../support/browser.mjs'
import { mkdir, readFile, writeFile, mkdtemp, rm, stat, copyFile } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-movies-'))
const images = path.join(dir, 'images')
await mkdir(images)
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const files = []
for (const [i, s] of board.scenes.entries()) {
  const file = 'Test ' + (i % 2) + '.mkv'
  const full = path.join(dir, file)
  if (i < 2) {
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=s=320x180:r=25:d=7',
      '-vf',
      i ? 'hflip' : 'vflip',
      '-c:v',
      'libx264',
      full,
    ])
    files.push(full)
  }
  const video = { file, bytes: (await stat(full)).size, frame: 1 + 25 * i, timeUs: i * 1000000 }
  board.gallery[i].video = video
  await copyFile('storyboard/images/' + s.image, path.join(images, s.image))
}
const [a, b, c, d] = board.scenes
/**
 * Create a timed test layer.
 * @param image - Image asset name.
 * @param from - Normalized start time.
 * @returns The layer fixture.
 */
const layer = (image, from = 0) => ({
  type: 'pip',
  a: [60, 80],
  b: [320, 200],
  color: '#973372',
  width: 3,
  layer: { image, from },
})
a.duration = 3
a.transition = 'Überblendung'
a.transitionDuration = 0.6
a.marks = [
  {
    ...layer(b.image),
    type: 'mask',
    points: [
      [20, 10],
      [500, 10],
      [500, 420],
      [20, 420],
    ],
    layer: { image: b.image, flip: true, placement: { scale: 0.8, origin: [14, 30] } },
  },
  layer(c.image),
  layer(d.image, 0.3),
]
b.marks = []
b.duration = 2
board.scenes = [a, b]
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5429 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1200, height: 840 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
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
 * Inspect original footage in the current preview.
 * @returns The rendered slot state.
 */
const snapshot = () =>
  page
    .locator('.player .film img,.player .film image')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('src') || n.getAttribute('href')))
/**
 * Grant source files and start footage playback.
 * @param paths - Local test video paths.
 * @returns A promise that resolves on completion.
 */
const activate = async (paths) => {
  const event = page.waitForEvent('filechooser')
  await click('.originals')
  await (await event).setFiles(paths)
  await page.waitForFunction(
    () =>
      document.querySelector('.originals')?.getAttribute('aria-pressed') === 'true' &&
      document.querySelector('.film img')?.src.startsWith('data:image/jpeg'),
  )
}
/**
 * Seek to a fraction of the preview.
 * @param fraction - Normalized slider position.
 * @returns A promise that resolves on completion.
 */
async function at(fraction) {
  const r = await q('.controls .q-slider').boundingBox()
  await page.mouse.click(r.x + fraction * r.width, r.y + r.height / 2)
  await page.waitForTimeout(300)
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await click('.preview')
  await activate(files)
  await page.waitForTimeout(100)
  const first = await snapshot()
  assert.equal(first.length, 3)
  assert.ok(first.every((u) => u.startsWith('data:image/jpeg')))
  await page.waitForTimeout(350)
  const second = await snapshot()
  assert.ok(first.every((v, i) => v !== second[i]))
  await click('.screen')
  const still = await snapshot()
  await page.waitForTimeout(250)
  assert.deepEqual(await snapshot(), still)
  await at(0.28)
  const delayed = await snapshot()
  assert.equal(delayed.length, 4)
  assert.ok(delayed.every((u) => u.startsWith('data:image/jpeg')))
  assert.equal(await page.locator('.player clipPath path').count(), 3)
  await at(0.54)
  assert.equal(await page.locator('.film').count(), 2)
  assert.equal((await snapshot()).length, 5)
  assert.ok((await snapshot()).every((u) => u.startsWith('data:image/jpeg')))
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(250)
  assert.equal((await snapshot()).length, 1)
  await click('.originals')
  assert.ok((await snapshot())[0].startsWith('data:image/webp'))
  await page.keyboard.press('ArrowLeft')
  await activate(files.slice(0, 1))
  await q('.missing').waitFor()
  await page.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log(
    'Concurrent playback, moving mask, two files, delayed PiP, pause, seek, dissolve, fallback and close OK',
  )
} catch (err) {
  console.error(
    errors,
    await q('body')
      .innerText()
      .then((s) => s.slice(-300)),
  )
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
