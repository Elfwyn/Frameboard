import { checkFrameTiming } from './checkFrameTiming.mjs'
import { locale } from '../../../tools/release/capture/capture-locale.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm, stat } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

// Use actual frames and timestamps from the chaptered, 25 fps sample film.
const demo = 'tmp/pdfs/Beispiele'
const file = 'Probefilm.mkv'
const bytes = (await stat(path.join(demo, file))).size
const dir = await mkdtemp(path.join(tmpdir(), 'fb-montage-'))
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const base = board.scenes[0]
Object.assign(base, {
  marks: [],
  duration: 4,
  camera: 'Statisch',
  title: 'Vier Frames',
  action: 'Zwei Motive vor einem gemeinsamen Hintergrund.',
  direction: 'Zwei Bildfenster teilen sich den rechten Rand.',
  effects: 'Vier Videomarken auf vier Ebenen.',
})
board.title = 'Vier Frames'
board.scenes = [base]
board.gallery = []
await mkdir(path.join(dir, 'images'))
await copyFile('storyboard/images/' + base.image, path.join(dir, 'images', base.image))
for (const [i, t] of [1, 5, 9, 12].entries()) {
  const image = 'frame-' + i + '.png'
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-ss',
    String(t),
    '-i',
    path.resolve(demo, file),
    '-frames:v',
    '1',
    '-update',
    '1',
    path.join(dir, 'images', image),
  ])
  board.gallery.push({
    id: 'f' + i,
    image,
    title: ['Totale', 'Nahaufnahme', 'Detail', 'Halbtotale'][i],
    video: { file, bytes, frame: t * 25 + 1, timeUs: t * 1000000 },
  })
}
const boardPath = path.join(dir, 'board.json')
await writeFile(boardPath, JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5426 })
const page = await browser.newPage({
  locale,
  viewport: { width: 1480, height: 1010 },
  deviceScaleFactor: 1.35,
})
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.setDefaultTimeout(4500)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s).first()
/**
 * Simulate a keyboard shortcut.
 * @param k - Keyboard key or shortcut.
 * @returns A promise for the key press.
 */
const key = (k) => page.keyboard.press(k)
/**
 * Draw a path using pointer input.
 * @param points - Ordered drawing coordinates.
 * @returns A promise that resolves on completion.
 */
const draw = async (points) => {
  const box = await q('.drawing').boundingBox()
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(box.x + (box.width * x) / 384, box.y + (box.height * y) / 216, {
      steps: i ? 5 : 1,
    })
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
}
/**
 * Place a gallery frame in the selected layer type.
 * @param i - Gallery index.
 * @param type - Mark type.
 * @returns A promise that resolves on completion.
 */
const use = async (i, type) => {
  await q('.gallery-tab').hover()
  const btn = page.locator('.gallery-strip button').nth(3 - i)
  await btn.click({ button: 'right' })
  await q('[data-source-tool=' + type + ']').click()
  await q('.source-actions').waitFor({ state: 'detached' })
  if (type === 'mask') {
    const src = await q('.trace-source').getAttribute('src')
    assert.equal(src, await btn.locator('img').getAttribute('src'))
  }
}
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(boardPath, 'utf8'))
try {
  await page.goto(server.resolvedUrls.local[0])
  await q('.frame img').click()
  await use(0, 'mask')
  await key('Escape')
  assert.equal(await page.locator('.trace-source').count(), 0)
  await use(0, 'mask')
  await draw([
    [308, 55],
    [321, 51],
    [330, 54],
    [331, 65],
    [326, 71],
    [335, 77],
    [336, 94],
    [341, 108],
    [339, 119],
    [330, 123],
    [331, 166],
    [327, 170],
    [330, 181],
    [319, 181],
    [306, 180],
    [307, 175],
    [309, 169],
    [303, 121],
    [297, 115],
    [297, 104],
    [302, 88],
    [304, 77],
    [312, 71],
    [306, 63],
    [308, 55],
  ])
  await draw([
    [317, 117],
    [180, 124],
  ])
  await page.keyboard.down('Alt')
  await page.mouse.wheel(0, -120)
  await page.keyboard.up('Alt')
  await page.waitForTimeout(150)
  await use(2, 'mask')
  await draw([
    [155, 0],
    [288, 0],
    [285, 23],
    [241, 48],
    [216, 137],
    [252, 162],
    [240, 190],
    [194, 166],
    [171, 147],
    [161, 99],
    [179, 57],
    [150, 31],
    [155, 0],
  ])
  await draw([
    [205, 80],
    [74, 80],
  ])
  await use(1, 'pip')
  await draw([
    [238, 1],
    [383, 106],
  ])
  await checkFrameTiming({ use, draw, q, page, read, base, board, dir, demo, key, file, errors })
} catch (error) {
  console.error(errors)
  await page.screenshot({ path: '/tmp/fb-video-failed.png' })
  throw error
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
