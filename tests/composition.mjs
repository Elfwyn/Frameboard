import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdtemp, readFile, writeFile, rm, cp } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-art-'))
await cp('storyboard/images', path.join(dir, 'images'), { recursive: true })
const board = JSON.parse(await readFile('storyboard/board.json', 'utf8'))
delete board.track
delete board.columns
delete board.gallery
board.scenes = board.scenes.slice(0, 4)
board.offset = 0
board.scenes[0].duration = 3
const file = path.join(dir, 'board.json')
await writeFile(file, JSON.stringify(board))
const read = async () => JSON.parse(await readFile(file, 'utf8'))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5394 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
const find = (s) => page.locator(s)
const click = (t) => page.getByText(t).first().click()
const right = async (loc, x = 25, y = 36) => loc.click({ button: 'right', position: { x, y } })
const saved = () => find('.status').filter({ hasText: 'Gespeichert' }).waitFor()
const shot = async (label) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
  }
}
const view = () => find('.switch-view').click()
const drawing = find('.drawing')
const drag = async (points) => {
  const box = await drawing.boundingBox()
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: i ? 12 : 1 })
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
}
const tool = async (type, points) => {
  await right(drawing)
  await find('.montage-menu').click()
  await find('[data-tool="' + type + '"]').click()
  await find('.montage-menu').waitFor({ state: 'detached' })
  await drag(points)
  await drawing.locator('[data-kind="' + type + '"]').waitFor()
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await saved()
  await view()
  const files = board.scenes.map((s) => 'storyboard/images/' + s.image)
  await find('.gallery input[type=file]').setInputFiles([...files, files[0]])
  const cards = find('.concept')
  await cards.nth(4).waitFor()
  await saved()
  assert.equal((await read()).gallery.length, 5)
  const boxes = await cards.evaluateAll((els) => els.map((el) => el.offsetTop))
  assert.equal(boxes[0], boxes[3])
  assert(boxes[4] > boxes[3])
  await cards.first().locator('.caption input').fill('Bahnhof im Morgenlicht')
  await cards.first().locator('.caption input').blur()
  await saved()
  await shot('concepts')
  await cards.first().locator('button').click()
  await find('.lightbox img').waitFor()
  await page.keyboard.press('ArrowRight')
  assert.equal(await find('.lightbox img').getAttribute('alt'), (await read()).gallery[1].title)
  await page.keyboard.press('Escape')
  await find('.lightbox').waitFor({ state: 'detached' })
  await right(cards.first())
  await click('Als neue Szene einfügen')
  await saved()
  const copied = await read()
  assert.equal(copied.scenes.at(-1).image, copied.gallery[0].image)
  await find('.scene .frame').nth(2).click()
  const tab = find('.gallery-tab')
  const strip = find('.gallery-strip')
  const imageInEditor = () => find('.artwork > img').getAttribute('src')
  const before = await imageInEditor()
  await tab.hover()
  await strip.waitFor()
  await drawing.hover()
  await strip.waitFor({ state: 'hidden' })
  await tab.hover()
  await shot('editor-gallery')
  const choices = strip.locator('button')
  assert.equal(await choices.count(), 5)
  assert.equal(await choices.first().getAttribute('title'), copied.gallery[4].title)
  const transform = await find('.artwork').evaluate((el) => el.style.transform)
  await strip.hover()
  await page.mouse.wheel(0, 340)
  await page.waitForFunction(() => document.querySelector('.gallery-strip').scrollTop > 0)
  assert.equal(await find('.artwork').evaluate((el) => el.style.transform), transform)
  const choice = choices.nth(3)
  const chosen = await choice.locator('img').getAttribute('src')
  await choice.click()
  await strip.waitFor({ state: 'hidden' })
  assert.equal(await imageInEditor(), chosen)
  await page.keyboard.press('Control+z')
  assert.equal(await imageInEditor(), before)
  await tab.hover()
  await choice.click()
  await click('Fertig')
  await saved()
  const changed = (await read()).scenes[2]
  assert.equal(changed.image, copied.gallery[1].image)
  assert.deepEqual(changed.marks, copied.scenes[2].marks)
  assert.equal(changed.title, copied.scenes[2].title)
  console.log('Galerielasche, Mausrad, Bildübernahme, Rückgängig und Speichern OK')
  await view()
  await right(cards.first())
  await click('Aus Galerie entfernen')
  await saved()
  assert.equal((await read()).gallery.length, 4)
  await view()
  await page.reload()
  await saved()
  assert.equal(await find('.scene:last-of-type .frame img').count(), 1)
  console.log('Galerie, vier Spalten, Großansicht und unabhängige Bildverwendung OK')
  await find('.scene .frame').first().click()
  await right(drawing)
  await find('.camera-menu').click()
  const cue = find('.cue-fields')
  await cue.locator('select').nth(1).selectOption('1.5')
  await cue.locator('select').first().selectOption('linear')
  await cue.locator('[data-cue=from]').fill('0.2')
  await cue.locator('[data-cue=from]').blur()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await find('.montage-menu').waitFor({ state: 'detached' })
  await tool('split', [
    [0.62, 0.06],
    [0.42, 0.93],
  ])
  await right(drawing)
  await find('.montage-menu').click()
  await find('.layer-row').first().click()
  await find('.layer-framing').selectOption('centreCrop')
  for (let n = 0; n < 3; n++) await page.keyboard.press('Escape')
  await find('.montage-menu').waitFor({ state: 'detached' })
  await tool('pip', [
    [0.05, 0.64],
    [0.36, 0.95],
  ])
  await right(drawing)
  await find('.montage-menu').click()
  await find('.layer-row').last().click()
  const form = find('.layer-fields')
  const image = (await read()).gallery[1].image
  await form.locator('.layer-source').selectOption('image:' + image)
  await form.locator('[data-cue=from]').fill('0.4')
  await form.locator('[data-cue=from]').blur()
  await form.locator('.layer-entry').selectOption('fadeIn')
  await form.getByText('Bewegungspfeil zeichnen').click()
  await find('.montage-menu').waitFor({ state: 'detached' })
  await drag([
    [0.13, 0.77],
    [0.33, 0.57],
  ])
  await shot('montage')
  await page.keyboard.press('r')
  await find('.player [data-layer=split]').waitFor()
  await find('.player [data-layer=pip]').waitFor()
  await shot('montage-preview')
  await page.keyboard.press('Escape')
  await find('.player').waitFor({ state: 'detached' })
  await find('.drawing').waitFor()
  await right(drawing)
  await click('Übergang')
  await find('.cue-fields input[type=number]').fill('1.2')
  await find('.cue-fields input[type=number]').blur()
  await click('Irisblende')
  await click('Fertig')
  await saved()
  const first = (await read()).scenes[0]
  assert.equal(first.cameraCue.magnification, 1.5)
  assert.equal(first.cameraCue.from, 0.2 / 3)
  assert.equal(first.cameraCue.curve, 'linear')
  assert.equal(first.transition, 'Irisblende')
  assert.equal(first.transitionDuration, 1.2)
  assert.equal(first.marks.at(-1).layer.image, image)
  assert.equal(first.marks.at(-1).layer.from, 0.4 / 3)
  assert(first.marks.at(-1).layer.travel)
  await find('.preview').click()
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.film')].some((el) => el.style.clipPath.startsWith('circle(')),
  )
  await page.keyboard.press('Escape')
  console.log('Splitscreen, Bild im Bild, Zeitfenster, Ebenenbewegung und Irisblende OK')
  await find('.scene .frame').nth(1).click()
  await tool('mask', [
    [0.34, 0.08],
    [0.57, 0.14],
    [0.75, 0.39],
    [0.62, 0.86],
    [0.3, 0.97],
    [0.12, 0.52],
    [0.33, 0.08],
  ])
  await shot('mask-edit')
  await click('Fertig')
  await saved()
  await right(find('.scene .frame').nth(1))
  await click('In Galerie übernehmen')
  await page.waitForFunction(() =>
    document.querySelector('.q-notifications').innerText.includes('Konzeptgalerie'),
  )
  await saved()
  assert.equal((await read()).gallery.length, 5)
  await find('.brand').click()
  const dl = page.waitForEvent('download')
  await click('Projekt exportieren')
  const result = await dl
  const pack = JSON.parse(await readFile(await result.path(), 'utf8'))
  assert(pack.assets[image])
  await find('input[accept=".json"]').setInputFiles(await result.path())
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.scene [data-layer=pip] image') !== null)
  await saved()
  const after = await read()
  assert.notEqual(after.gallery[1].image, image)
  assert.equal(after.gallery[1].image, after.scenes[0].marks.at(-1).layer.image)
  await view()
  await shot('gallery-restored')
  assert.equal(await cards.count(), 5)
  assert.deepEqual(errors, [])
  console.log('Freistellung, Galerie-Schnappschuss und Projekttransfer OK')
} catch (e) {
  await shot('composition-error')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
