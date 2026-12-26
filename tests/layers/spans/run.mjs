import { checkResize } from './checkResize.mjs'
import { checkZOrder } from './checkZOrder.mjs'
import { checkRaster } from './checkRaster.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-span-'))
const file = path.join(dir, 'board.json')
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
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
const { browser, server } = await startBrowser({ port: 5416, host: '127.0.0.1' })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1250, height: 1000 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.setDefaultTimeout(7500)
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s)
const bars = q('.asset-bar[data-slot="1"]')
/**
 * Commit the span dialog.
 * @returns A promise that resolves on completion.
 */
async function apply() {
  await q('.asset-save').click()
  await q('.asset-dialog').waitFor({ state: 'detached' })
  await page.locator('.status').filter({ hasText: 'Gespeichert' }).waitFor()
}
try {
  await page.goto(server.resolvedUrls.local[0])
  /**
   * Locate one storyboard row.
   * @param i - Zero-based scene index.
   * @returns The row locator.
   */
  const scene = (i) => q('.scene').nth(i)
  /**
   * Open a row context action.
   * @param i - Zero-based scene index.
   * @param action - Requested action.
   * @param selector - CSS selector.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Open the layer panel for a given scene.
   * @param i - Zero-based scene index.
   * @returns A promise that resolves on completion.
   */
  const openLayers = async (i) => {
    await scene(i).locator('.frame').click()
    await q('.layers-tab').click()
    await q('.layer-panel').waitFor()
  }
  const levels = q('.layer-panel .level')
  /**
   * Apply or discard the current drawing draft.
   * @param apply - Whether to save.
   * @returns A promise that resolves on completion.
   */
  const closeEditor = async (apply = false) => {
    await q(apply ? '.done' : '.cancel-edit').click()
    await q('.editor').waitFor({ state: 'detached' })
    await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  }
  await menu(0, '.extend-next')
  const extended = await read()
  await checkRaster({ scene, q, openLayers, levels, closeEditor, page, read, extended })
  await checkZOrder({ q, levels, scene, page, closeEditor, read, extended, openLayers, menu, bars })
  await checkResize({ scene, page, q, bars, read, menu, apply, errors })
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
