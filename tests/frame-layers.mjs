import { locale } from '../tools/release/capture-locale.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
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
const server = await createServer({ server: { port: 5426 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({
  locale,
  viewport: { width: 1480, height: 1010 },
  deviceScaleFactor: 1.35,
})
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.setDefaultTimeout(4500)
const q = (s) => page.locator(s).first()
const key = (k) => page.keyboard.press(k)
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
  await use(3, 'pip')
  await draw([
    [238, 110],
    [383, 215],
  ])
  await q('.layers-tab').click()
  assert.equal(await page.locator('.level').count(), 5)
  assert.equal(await page.locator('.scene-level').count(), 1)
  assert.equal(await page.locator('.level small .q-icon').count(), 4)
  await page.mouse.move(10, 40)
  if (process.env.SHOTS) await q('.editor').screenshot({ path: process.env.SHOTS + '/vier-frames.png' })
  await q('.done').click()
  await page.waitForTimeout(750)
  const saved = await read()
  const scene = saved.scenes[0]
  assert.equal(scene.image, base.image)
  assert.deepEqual(
    scene.marks.map((m) => m.type),
    ['mask', 'mask', 'pip', 'pip'],
  )
  assert.ok(scene.marks[0].layer.placement.scale > 1)
  assert.ok(scene.marks[1].layer.placement.origin[0] < -300)
  const plan = () =>
    page.evaluate(async (b) => (await import('/src/cutPlan.ts')).cutPlan(b)[0].clips, saved)
  const clips = await plan()
  assert.deepEqual(
    clips.map((c) => [c.role, c.source.timeUs]),
    [
      ['mask-1', 1000000],
      ['mask-2', 9000000],
      ['pip-3', 5000000],
      ['pip-4', 12000000],
    ],
  )
  assert.deepEqual(
    clips.map((c) => c.source.frame),
    [26, 226, 126, 301],
  )
  scene.marks[1].layer.hidden = true
  assert.equal((await plan()).length, 3)
  delete scene.marks[1].layer.hidden
  if (process.env.SHOTS) {
    const assets = {}
    for (const image of [base.image, ...board.gallery.map((g) => g.image)]) {
      assets[image] =
        'data:image/' +
        image.split('.').pop() +
        ';base64,' +
        (await readFile(path.join(dir, 'images', image))).toString('base64')
    }
    await writeFile(
      path.join(demo, 'Vier Frames.frameboard.json'),
      JSON.stringify({ board: saved, assets }),
    )
  }
  await page.reload()
  await q('.frame img').click()
  await key('r')
  await q('.player').waitFor()
  await key('Space')
  assert.equal(await page.locator('.player [data-layer]').count(), 4)
  if (process.env.SHOTS)
    await q('.player .film').screenshot({ path: process.env.SHOTS + '/vier-vorschau.png' })
  const picker = page.waitForEvent('filechooser')
  await q('.originals').click()
  await (await picker).setFiles(path.resolve(demo, file))
  await page.waitForFunction(
    () => document.querySelectorAll('.film image[href^="data:image/jpeg"]').length === 4,
  )
  await page.waitForTimeout(540)
  await q('.screen').click()
  await page.waitForTimeout(250)
  if (process.env.SHOTS) await q('.player').screenshot({ path: process.env.SHOTS + '/originale.png' })
  assert.deepEqual(errors, [])
  console.log('2 moved video cutouts, resize, 2 PIPs, 4 source frames in cut plan, save and preview OK')
} catch (error) {
  console.error(errors)
  await page.screenshot({ path: '/tmp/fb-video-failed.png' })
  throw error
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
