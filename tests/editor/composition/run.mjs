import { checkComposition } from './checkComposition.mjs'
import { startBrowser } from '../../support/browser.mjs'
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
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(file, 'utf8'))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5394 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const find = (s) => page.locator(s)
/**
 * Click the matching test control.
 * @param t - Control text or selector.
 * @returns A promise for the click.
 */
const click = (t) => page.getByText(t).first().click()
/**
 * Open the context menu at a local position.
 * @param loc - Element locator.
 * @param x - Horizontal position.
 * @param y - Vertical position.
 * @returns A promise resolving to the click result.
 */
const right = async (loc, x = 25, y = 36) => loc.click({ button: 'right', position: { x, y } })
/**
 * Wait for the saved indicator.
 * @returns A promise that resolves when saving is complete.
 */
const saved = () => find('.status').filter({ hasText: 'Gespeichert' }).waitFor()
/**
 * Save a screenshot when capture is enabled.
 * @param label - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (label) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
  }
}
/**
 * Switch between the gallery and the scene sheet.
 * @returns A promise for the view change.
 */
const view = () => find('.switch-view').click()
const drawing = find('.drawing')
/**
 * Draw a path using pointer input.
 * @param points - Ordered drawing coordinates.
 * @returns A promise that resolves on completion.
 */
const drag = async (points) => {
  const box = await drawing.boundingBox()
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: i ? 12 : 1 })
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
}
/**
 * Activate a drawing tool and trace the test path.
 * @param type - Mark type.
 * @param points - Ordered drawing coordinates.
 * @returns A promise that resolves on completion.
 */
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
  /**
   * Read the displayed editor image.
   * @returns A promise for its source URL.
   */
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
  await checkComposition({
    find,
    read,
    drag,
    shot,
    page,
    right,
    drawing,
    click,
    saved,
    tool,
    view,
    cards,
    errors,
  })
} catch (e) {
  await shot('composition-error')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
