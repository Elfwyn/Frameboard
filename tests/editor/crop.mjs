import { startBrowser } from '../support/browser.mjs'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-crop-'))
process.env.FRAMEBOARD_DIR = dir
const file = path.join(dir, 'board.json')
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(file, 'utf8'))
const { browser, server } = await startBrowser({ port: 5376 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s)
const drawing = q('.drawing')
const img = q('.artwork > img')
/**
 * Open the crop context menu.
 * @returns A promise resolving to the click result.
 */
const menu = async () => drawing.click({ button: 'right', position: { x: 50, y: 45 } })
/**
 * Wait for the saved indicator.
 * @returns A promise that resolves when saving is complete.
 */
const saved = () => q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
/**
 * Choose a framing action by its label.
 * @param label - Display label.
 * @returns A promise that resolves on completion.
 */
const action = async (label) => {
  await menu()
  await page.getByText(label).click()
  await q('.filter-menu').waitFor({ state: 'detached' })
}
/**
 * Apply a filter through the image menu.
 * @param name - Filter name.
 * @returns A promise that resolves on completion.
 */
const filter = async (name) => {
  await menu()
  await q('.filter-menu').click()
  await q('[data-filter=' + name + ']').click()
  await q('.filter-menu').waitFor({ state: 'detached' })
  await q('.done:enabled').waitFor()
  await img.evaluate((el) => el.decode())
}
/**
 * Inspect the active artwork layout.
 * @returns The applied image styles.
 */
const style = () => img.evaluate((el) => el.style.cssText)
try {
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 600
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, 400, 600)
    ctx.fillStyle = 'blue'
    ctx.fillRect(100, 0, 200, 600)
    return canvas.toDataURL()
  })
  await mkdir(path.join(dir, 'images'))
  await writeFile(path.join(dir, 'images/test.png'), Buffer.from(data.split(',')[1], 'base64'))
  const base = JSON.parse(await readFile('storyboard/board.json', 'utf8')).scenes[0]
  const scene = {
    ...base,
    duration: 12,
    image: 'test.png',
    crop: undefined,
    filter: undefined,
    marks: [],
  }
  await writeFile(
    file,
    JSON.stringify({ title: 'Test', offset: 0, scenes: [scene, { ...scene, id: 'second' }] }),
  )
  await page.goto(server.resolvedUrls.local[0])
  await saved()
  await q('.frame').first().click()
  await img.evaluate((el) => el.decode())
  await action('Rahmen ausfüllen')
  assert.equal(await img.evaluate((el) => el.style.width), '100%')
  assert.match(await style(), /266\.66/)
  const filled = await style()
  await action('Bild zuschneiden')
  await drawing.hover()
  await page.mouse.wheel(0, -250)
  await page.waitForFunction(() => parseFloat(document.querySelector('.artwork img').style.width) > 120)
  const zoom = await style()
  const box = await drawing.boundingBox()
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.65, { steps: 10 })
  await page.mouse.up()
  const cropped = await style()
  assert.notEqual(cropped, zoom)
  await q('.accept-crop').click()
  await action('Bild zuschneiden')
  await drawing.hover()
  await page.mouse.wheel(0, 300)
  await page.keyboard.press('Escape')
  assert.equal(await style(), cropped)
  await page.keyboard.press('Control+z')
  assert.equal(await style(), filled)
  await action('Ganzes Bild einpassen')
  assert.equal(await style(), '')
  await page.keyboard.press('Control+z')
  await filter('grayscale')
  const gray = await img.getAttribute('src')
  assert.notEqual(gray, data)
  await filter('originalImage')
  assert.equal(await img.getAttribute('src'), data)
  await filter('sketch')
  const lines = await img.getAttribute('src')
  assert.notEqual(lines, gray)
  const stats = await img.evaluate((el) => {
    const c = document.createElement('canvas')
    c.width = 400
    const ctx = c.getContext('2d')
    ctx.drawImage(el, 0, 0)
    return Array.from(ctx.getImageData(0, 75, 400, 1).data).filter((_, i) => i % 4 === 0)
  })
  assert.equal(stats.filter((x) => x < 100).length, 2)
  assert.equal(stats[175], 255)
  assert.equal(await style(), filled)
  await q('.done').click()
  await saved()
  const b = await read()
  assert.equal(b.scenes[0].filter, 'sketch')
  assert(b.scenes[0].crop.h > 2.66)
  assert.equal(b.scenes[1].filter, undefined)
  assert.equal(b.scenes[1].crop, undefined)
  await page.reload()
  await saved()
  assert.equal(await q('.frame img').first().getAttribute('src'), lines)
  assert.equal(await q('.frame img').last().getAttribute('src'), data)
  await q('.preview').click()
  const preview = q('.film-art img').first()
  await preview.waitFor()
  assert.equal(await preview.getAttribute('src'), lines)
  assert.equal(await preview.evaluate((el) => el.style.cssText), filled)
  await page.keyboard.press('Escape')
  await q('.frame').first().click({ button: 'right' })
  await page.getByText('In Galerie übernehmen').click()
  await q('.q-notifications').filter({ hasText: 'Konzeptgalerie' }).waitFor({ state: 'attached' })
  await saved()
  assert.notEqual((await read()).gallery[0].image, 'test.png')
  assert.deepEqual(errors, [])
  console.log('Crop, zoom, drag, cancel, undo, filter pixels, persistence, player and snapshot OK')
} catch (e) {
  console.log(errors)
  await page.screenshot({ path: path.join(tmpdir(), 'fb-crop-error.png') })
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
