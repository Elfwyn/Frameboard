import { locale } from '../tools/release/capture-locale.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-wand-'))
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const base = board.scenes[0]
base.marks = []
board.scenes = [base]
await mkdir(path.join(dir, 'images'))
await copyFile('storyboard/images/' + base.image, path.join(dir, 'images', base.image))
board.gallery = [board.gallery[0], { id: 'sample', title: 'Kontur', image: 'sample.png' }]
if (process.env.SHOTS) {
  const sample = JSON.parse(await readFile('output/release/Zehn Ebenen.frameboard.json', 'utf8'))
  await writeFile(
    path.join(dir, 'images', 'brush.png'),
    Buffer.from(sample.assets['person-7.png'].split(',')[1], 'base64'),
  )
  board.gallery.push({ id: 'brush', title: 'Motiv', image: 'brush.png' })
}
const file = path.join(dir, 'board.json')
await writeFile(file, JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5433 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({
  locale,
  viewport: { width: 1450, height: 940 },
  deviceScaleFactor: 1.35,
})
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.setDefaultTimeout(4800)
const q = (s) => page.locator(s).first()
const click = (s) => q(s).click()
const key = (k) => page.keyboard.press(k)
const shot = async (name, selector) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await q(selector).screenshot({ path: path.join(process.env.SHOTS, name + '.png') })
  }
}
const gesture = async (a, b = a, mod) => {
  const r = await q('.drawing').boundingBox()
  if (mod) await page.keyboard.down(mod)
  const move = ([x, y]) =>
    page.mouse.move(r.x + (x * r.width) / 960, r.y + (y * r.height) / 540, { steps: 5 })
  await move(a)
  await page.mouse.down()
  await move(b)
  await page.mouse.up()
  if (mod) await page.keyboard.up(mod)
}
const select = async (name) => {
  await q('.gallery-tab').hover()
  await page.locator('.gallery-strip button').filter({ hasText: name }).click({ button: 'right' })
  await click('[data-source-tool=wand]')
  await q('.wand-stage canvas').waitFor()
  await page.waitForTimeout(350)
}
try {
  const img = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 960
    c.height = 540
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 960, 540)
    ctx.fillStyle = '#15377a'
    ctx.fillRect(130, 100, 390, 350)
    ctx.fillStyle = '#5077ae'
    ctx.fillRect(520, 100, 200, 350)
    ctx.fillStyle = 'white'
    ctx.fillRect(245, 185, 80, 90)
    return c.toDataURL()
  })
  await writeFile(path.join(dir, 'images', 'sample.png'), Buffer.from(img.split(',')[1], 'base64'))
  await page.goto(server.resolvedUrls.local[0])
  await q('.frame img').click()
  if (process.env.SHOTS) {
    await select('Motiv')
    await gesture([483, 285])
    await page.mouse.move(10, 30)
    await shot('zauberstab', '.editor')
    await key('Escape')
    await q('.wand-stage').waitFor({ state: 'detached' })
  }
  await select('Kontur')
  await gesture([350, 190], [415, 190])
  assert.match(await q('.wand-readout').innerText(), /10[0-9]|11[0-9]/)
  await key('i')
  await key('Control+z')
  await gesture([810, 315], [827, 336], 'Shift')
  await gesture([420, 190], [443, 220], 'Alt')
  await key('Enter')
  await q('.wand-stage').waitFor({ state: 'detached' })
  const pathData = () => q('.drawing [data-kind=mask] path').getAttribute('d')
  const d = await pathData()
  assert.equal(d.split('M').length, 5)
  assert.ok(d.includes('960'))
  await click('.contour-switch')
  await q('.drawing [data-handle="0"]').dragTo(q('.drawing'), { targetPosition: { x: 180, y: 126 } })
  assert.notEqual(d, await pathData())
  await key('Control+z')
  assert.equal(d, await pathData())
  await click('.layers-tab')
  await click('.mini')
  await click('.refine-mask')
  await page.waitForTimeout(500)
  await key('Escape')
  assert.equal(await pathData(), d)
  await click('.mini')
  await click('.refine-mask')
  await page.waitForTimeout(500)
  await gesture([250, 195], [300, 240], 'Shift')
  await click('.apply-region')
  assert.notEqual(await pathData(), d)
  await click('.done')
  await page.waitForTimeout(750)
  const saved = JSON.parse(await readFile(file, 'utf8')).scenes[0]
  assert.equal(saved.marks.length, 1)
  assert.ok(saved.marks[0].rings.length >= 2)
  await page.reload()
  await click('.frame')
  await key('r')
  await q('.player [data-layer=mask]').waitFor()
  assert.equal(await q('.player clipPath path').getAttribute('clip-rule'), 'evenodd')
  await key('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await q('.drawing').click({ button: 'right', position: { x: 20, y: 25 } })
  await click('.montage-menu')
  await click('[data-tool=wand]')
  await page.waitForTimeout(350)
  await key('Escape')
  await q('.wand-stage').waitFor({ state: 'detached' })
  assert.deepEqual(errors, [])
  console.log(
    'Wand tolerance, inversion, brush add/remove, islands, holes, point drag, undo, refine, cancel, save & playback OK',
  )
} catch (err) {
  console.error(
    errors,
    await q('body')
      .innerText()
      .then((s) => s.slice(-300)),
  )
  await page.screenshot({ path: '/tmp/fb-wand-err.png' })
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
