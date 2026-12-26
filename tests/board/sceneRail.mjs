import { startBrowser } from '../support/browser.mjs'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-rail-'))
const template = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8')).scenes[0]
const scenes = Array.from({ length: 293 }, (_, i) => ({
  ...template,
  id: 's' + i,
  title: 'Scene ' + (i + 1),
  action: i % 5 ? '' : 'test '.repeat(60),
  image: '',
  look: undefined,
  filter: undefined,
  crop: undefined,
  marks: [],
  duration: 1,
}))
await writeFile(path.join(dir, 'board.json'), JSON.stringify({ title: 'Scenes', offset: 0, scenes }))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5428, host: '127.0.0.1' })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1380, height: 940 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.setDefaultTimeout(45000)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s)
try {
  await page.goto(server.resolvedUrls.local[0])
  const input = q('.rail-counter input')
  const tiles = q('.rail-tile')
  const peek = q('.rail-peek')
  await q('.rail-map').waitFor()
  const size = await tiles.count()
  assert.ok(size > 8 && size < 30)
  assert.equal(
    await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth),
    'none',
  )
  await tiles.first().hover()
  assert.equal(await peek.locator('b').innerText(), '01')
  assert.ok((await peek.boundingBox()).y >= 0)
  await tiles.nth(4).hover()
  await page.mouse.wheel(0, 100)
  await q('.rail-peek b').filter({ hasText: '06' }).waitFor()
  await tiles.nth(4).click()
  assert.equal(await input.inputValue(), '06')
  /**
   * Check the active scene after rail navigation.
   * @param i - Zero-based scene index.
   * @returns A promise that resolves on completion.
   */
  const check = async (i) => {
    await page.waitForFunction((i) => {
      const b = document.getElementById('row-s' + (i - 1)).getBoundingClientRect()
      return (
        b.top < innerHeight &&
        b.bottom > 0 &&
        Number(document.querySelector('.rail-counter input').value) === i
      )
    }, i)
  }
  await check(6)
  const map = await q('.rail-map').boundingBox()
  const x = map.x + map.width / 2
  await page.mouse.move(x, map.y + map.height * 0.5)
  assert.equal(await peek.locator('b').innerText(), '147')
  assert.equal(await input.inputValue(), '06')
  await page.mouse.down()
  await page.mouse.move(x, map.y + map.height - 1, { steps: 6 })
  await page.mouse.up()
  await check(293)
  const b = await peek.boundingBox()
  assert.ok(b.y + b.height <= 940)
  await input.fill('132')
  await input.press('Enter')
  await check(132)
  await q('.rail-tiles').focus()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await check(293)
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await check(1)
  await page.mouse.move(150, 300)
  await page.evaluate(() => document.querySelector('#row-s180').scrollIntoView({ block: 'center' }))
  await check(181)
  await page.setViewportSize({ width: 1060, height: 550 })
  await page.waitForFunction((n) => document.querySelectorAll('.rail-tile').length < n, size)
  await page.setViewportSize({ width: 640, height: 480 })
  assert.equal(await q('.scene-rail').isVisible(), true)
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  )
  assert.deepEqual(errors, [])
  console.log('Rail navigation, scrubbing, wheel, keyboard and resizing OK')
} catch (e) {
  console.log(
    await q('.scene-rail,.rail-map,.rail-tiles').evaluateAll((nodes) =>
      nodes.map((el) => [el.className, el.offsetHeight, el.offsetWidth]),
    ),
    errors,
    (await page.locator('body').innerText()).slice(0, 200),
  )
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
