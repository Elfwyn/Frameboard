import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-span-'))
const file = path.join(dir, 'board.json')
const read = async () => JSON.parse(await readFile(file, 'utf8'))
{
  await mkdir(path.join(dir, 'images'))
  const pixel =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAJAQAAAAATUZGfAAAADklEQVQI12P4/58BBwIA8igR783d4XUAAAAASUVORK5CYII='
  await writeFile(path.join(dir, 'images', 'x.png'), Buffer.from(pixel, 'base64'))
  const template = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8')).scenes[0]
  const scenes = [0, 1, 2, 3].map((i) => ({
    ...template,
    id: 's' + i,
    title: 'Scene ' + i,
    image: 'x.png',
    duration: 1 + i,
    transition: 'Schnitt',
    marks: [],
  }))
  await writeFile(
    file,
    JSON.stringify({
      title: 'Example',
      offset: 0,
      scenes,
      gallery: [
        {
          id: 'one',
          image: 'x.png',
          title: 'Picture',
          video: { file: 'test.mkv', bytes: 123, frame: 1, timeUs: 0 },
        },
      ],
    }),
  )
}
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5416, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1250, height: 1000 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.setDefaultTimeout(7500)
const q = (s) => page.locator(s)
const bars = q('.asset-bar[data-slot="1"]')
async function apply() {
  await q('.asset-save').click()
  await q('.asset-dialog').waitFor({ state: 'detached' })
  await page.locator('.status').filter({ hasText: 'Gespeichert' }).waitFor()
}
try {
  await page.goto(server.resolvedUrls.local[0])
  const scene = (i) => q('.scene').nth(i)
  const menu = async (i, action, selector = '.frame') => {
    await scene(i).locator(selector).click({ button: 'right' })
    await q('.q-menu ' + action).click()
    await q('.q-menu').first().waitFor({ state: 'detached' })
  }
  await q('.scene').first().waitFor()
  assert.equal(await q('.asset-strips,.toggle-strips').count(), 0)
  assert.equal(await q('.rail-tile').count(), 4)
  assert.equal(await q('.rail-map').count(), 0)
  await menu(1, '.adjust-image')
  await q('.opacity-percent').fill('42')
  await q('.opacity-percent').press('Tab')
  assert.equal(await q('.image-opacity').inputValue(), '42')
  await q('.degrees').fill('27.5')
  await q('.mirrorX').click()
  await q('.mirrorY').click()
  await q('.image-dialog .step-back').click()
  assert.equal(await q('.mirrorY').getAttribute('aria-pressed'), 'false')
  await q('.image-dialog .step-forward').click()
  await q('.apply-look').click()
  await q('.image-dialog').waitFor({ state: 'detached' })
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual((await read()).scenes[1].look, {
    rotation: 27.5,
    opacity: 0.42,
    mirrorX: true,
    mirrorY: true,
  })
  for (const image of [scene(1).locator('.frame img'), q('#rail-1 img')]) {
    assert.equal(await image.evaluate((el) => el.style.opacity), '0.42')
    assert.match(await image.evaluate((el) => el.style.transform), /rotate\(27.5deg\) scale\(-1.*\)/)
  }
  const openLayers = async (i) => {
    await scene(i).locator('.frame').click()
    await q('.layers-tab').click()
    await q('.layer-panel').waitFor()
  }
  const levels = q('.layer-panel .level')
  const closeEditor = async (apply = false) => {
    await q(apply ? '.done' : '.cancel-edit').click()
    await q('.editor').waitFor({ state: 'detached' })
    await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  }
  await menu(0, '.extend-next')
  const extended = await read()
  // Render the actual SVG as in PDF export. White at 42% on black should be
  // grey, including the rotated corner beyond the original 818..1242 × 440..680 box.
  for (const svg of [scene(1).locator('.frame svg').first(), q('#rail-1 svg').first()]) {
    const [center, outside, corner] = await svg.evaluate(async (el) => {
      const copy = el.cloneNode(true)
      // Colour just the backdrop in this copy. The video timing fixture uses
      // the same source file for every scene.
      copy
        .querySelector('image')
        .setAttribute(
          'href',
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAJAQAAAAATUZGfAAAAC0lEQVQI12NgwAkAABsAAVJE5KkAAAAASUVORK5CYII=',
        )
      copy.setAttribute('width', '1280')
      copy.setAttribute('height', '720')
      const img = new Image()
      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(copy))
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      return [
        [1030, 560],
        [830, 450],
        [1160, 695],
      ].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[0])
    })
    assert.ok(Math.abs(center - 107) <= 2, 'blended centre ' + center)
    assert.equal(outside, 0)
    assert.ok(Math.abs(corner - 107) <= 2, 'rotated corner ' + corner)
  }
  await openLayers(0)
  assert.equal(await levels.count(), 1) // The original image is its own backdrop.
  await closeEditor()
  await openLayers(1)
  assert.equal(await levels.count(), 2)
  assert.match(await q('.layer-panel header').innerText(), /Ebenen · 2/)
  assert.match(await levels.first().innerText(), /Scene 1/)
  assert.match(await levels.last().innerText(), /Scene 0[\s\S]*01–02/)
  assert.equal(await q('.layer-panel .mini img').count(), 2)
  const win = q('.drawing .shared-window')
  const before = await win.boundingBox()
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
  await page.mouse.down()
  await page.mouse.move(before.x + before.width / 2 - 80, before.y + before.height / 2 - 40, {
    steps: 8,
  })
  await page.mouse.up()
  assert.ok((await win.boundingBox()).x < before.x - 75)
  await page.keyboard.press('Control+z')
  assert.ok(Math.abs((await win.boundingBox()).x - before.x) < 1)
  await page.keyboard.press('Control+y')
  await closeEditor(true)
  assert.ok((await read()).scenes[0].marks[0].a[0] < 818)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
  // The shared source belongs to the first shot. Sorting it in a later
  // shot changes only this shot's compositing order, never ownership or timing.
  const stack = (root) =>
    root.locator('[data-artwork]').evaluateAll((els) => els.map((el) => el.dataset.artwork))
  assert.deepEqual(await stack(q('.drawing')), ['backdrop', 'inset'])
  await q('.inherited .grip').dragTo(q('.scene-level'))
  assert.match(await levels.first().innerText(), /Scene 0/)
  assert.deepEqual(await stack(q('.drawing')), ['inset', 'backdrop'])
  assert.deepEqual(await stack(scene(1)), ['backdrop', 'inset'])
  await page.keyboard.press('Control+z')
  assert.deepEqual(await stack(q('.drawing')), ['backdrop', 'inset'])
  await q('.scene-level .grip').dragTo(q('.inherited'))
  assert.deepEqual(await stack(q('.drawing')), ['inset', 'backdrop'])
  await closeEditor(true)
  assert.deepEqual(await stack(scene(1)), ['inset', 'backdrop'])
  assert.deepEqual(await stack(scene(0)), ['backdrop'])
  assert.equal((await read()).scenes[1].marks.length, 0)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
  await q('.inherited .eye').click()
  assert.equal(await q('.drawing [data-layer]').count(), 0)
  assert.equal(await q('.scene [data-layer]').count(), 2)
  await q('.step-back').click()
  assert.equal(await q('.drawing [data-layer]').count(), 1)
  await q('.step-forward').click()
  assert.equal(await q('.drawing [data-layer]').count(), 0)
  await closeEditor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
  await q('.inherited .mini').click()
  await q('.shared-properties .image-opacity').fill('64')
  await page.keyboard.press('Escape')
  await q('.shared-properties').waitFor({ state: 'detached' })
  await q('.scene-level').click()
  await q('.image-opacity').fill('55')
  await page.keyboard.press('Escape')
  await q('.image-controls').waitFor({ state: 'detached' })
  assert.deepEqual(await read(), extended)
  await page.keyboard.press('r')
  await q('.player [data-layer] [opacity="0.64"]').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await closeEditor(true)
  const adjusted = await read()
  assert.equal(adjusted.scenes[0].marks[0].layer.opacity, 0.64)
  assert.equal(adjusted.scenes[1].look.opacity, 0.55)
  assert.equal(adjusted.scenes[1].marks.length, 0)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await page.keyboard.press('Control+z')
  await q('.asset-strips').first().waitFor({ state: 'detached' })
  await menu(1, '.extend-prev')
  assert.equal(await bars.count(), 2)
  await menu(1, '.extend-next')
  assert.equal(await bars.count(), 3)
  const dragBar = async (from, to) => {
    const a = await scene(from).locator('.asset-bar[data-slot="1"]').boundingBox()
    const b = await scene(to).boundingBox()
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await page.mouse.move(a.x + a.width / 2, b.y + b.height / 2, { steps: 10 })
    await page.mouse.up()
    await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
    assert.equal(await q('.asset-dialog').count(), 0)
  }
  await dragBar(2, 3)
  assert.equal(await bars.count(), 4)
  assert.equal((await read()).scenes[0].marks[0].layer.source, 's1')
  await dragBar(0, 1)
  assert.equal(await bars.count(), 3)
  await dragBar(1, 0)
  assert.equal(await bars.count(), 4)
  await dragBar(0, 1)
  await dragBar(3, 1)
  assert.equal(await q('.asset-strips').count(), 0)
  assert.equal((await read()).scenes.flatMap((s) => s.marks).length, 0)
  await menu(0, '.edit-strip')
  await q('.image-opacity').fill('65')
  await q('.image-rotation').fill('-32.5')
  await q('.mirrorX').click()
  await q('.asset-end').selectOption({ index: 2 })
  await q('.asset-behind').click()
  await q('.asset-dialog .step-back').click()
  await q('.asset-dialog .step-forward').click()
  await q('.corners button').nth(2).click()
  assert.equal(await q('.asset-samples [data-layer=pip]').count(), 3)
  await apply()
  assert.equal(await bars.count(), 3)
  assert.equal(await q('.scene [data-layer=pip]').count(), 3)
  assert.equal(await q('.asset-bar.first[data-slot="1"]').count(), 1)
  assert.equal(await q('.asset-bar.final[data-slot="1"]').count(), 1)
  const b = await read()
  assert.deepEqual(
    b.scenes.map((s) => s.marks.length),
    [1, 0, 0, 0],
  )
  assert.equal(b.scenes[0].marks[0].layer.through, b.scenes[2].id)
  assert.equal(b.scenes[0].marks[0].layer.behind, true)
  assert.equal(b.scenes[0].marks[0].layer.rotation, -32.5)
  assert.equal(b.scenes[0].marks[0].layer.opacity, 0.65)
  assert.equal(b.scenes[0].marks[0].layer.mirrorX, true)
  await q('.rail-tile').nth(1).hover()
  await q('.rail-peek [data-layer=pip]').waitFor()
  await page.reload()
  await bars.nth(1).click()
  {
    await q('.asset-end').selectOption({ index: 3 })
    await q('.asset-behind').click()
    await apply()
    assert.equal(await bars.count(), 4)
    assert.equal(await q('.scene [data-layer=pip] [transform*="rotate(-32.5)"]').count(), 4)
    assert.equal((await read()).scenes[0].marks[0].layer.behind, false)
    await page.keyboard.press('Control+z')
    await page.waitForFunction(() => document.querySelectorAll('.asset-bar[data-slot="1"]').length === 3)
    await q('.frame').nth(1).click()
    await q('.drawing [data-layer=pip]').waitFor()
    await page.keyboard.press('r')
    await q('.player [data-layer=pip]').waitFor()
    const result = await page.evaluate(async () => {
      const { splitScenes } = await import('/src/rhythm.ts')
      const { videoTracks } = await import('/src/cutPlan.ts')
      const { compose } = await import('/src/spans.ts')
      const { layerState } = await import('/src/effects.ts')
      const { call } = await import('/src/model.ts')
      const board = JSON.parse(await call('read_board'))
      board.scenes[0].marks[0].layer.travel = [
        [0, 0],
        [100, 0],
      ]
      const local = structuredClone(board)
      delete local.scenes[0].marks[0].layer.through
      const [first, second] = splitScenes(local, [0.5])
      if (first.marks[0].layer.through !== second.id || second.marks.length)
        throw Error('Local PiP duplicated')
      const scenes = splitScenes(board, [0.5, 4])
      const tracks = videoTracks({ ...board, scenes })
      const { frames } = compose(scenes)
      return [
        scenes.flatMap((s) => s.marks).length,
        tracks.map((t) => t[1]?.source.offsetUs || 0),
        layerState(frames[1].marks[0], 1).local,
        layerState(frames[2].marks[0], 0).local,
      ]
    })
    assert.equal(result[0], 1)
    assert.deepEqual(result[1], [0, 500000, 1000000, 3000000, 4000000, 0])
    assert.equal(result[2], result[3])
  }
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await q('.drawing').waitFor({ state: 'detached' })
  await bars.last().click()
  await q('.asset-remove').click()
  await q('.asset-dialog').waitFor({ state: 'detached' })
  assert.equal(await bars.count(), 0)
  assert.deepEqual(errors, [])
  console.log('Image spans, shared source and composed preview OK')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
