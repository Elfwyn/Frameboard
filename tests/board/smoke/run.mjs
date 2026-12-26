import { checkTiming } from './checkTiming.mjs'
import { checkRows } from './checkRows.mjs'
import { checkArtwork } from './checkArtwork.mjs'
import { startBrowser } from '../../support/browser.mjs'
import assert from 'node:assert/strict'
import { mkdtemp, cp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-'))
await cp('storyboard/images', path.join(dir, 'images'), { recursive: true })
const fixture = JSON.parse(await readFile('storyboard/board.json', 'utf8'))
delete fixture.track
delete fixture.gallery
delete fixture.columns
await writeFile(path.join(dir, 'board.json'), JSON.stringify(fixture))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5379, open: false })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(4500)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
const boardFile = path.join(dir, 'board.json')
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(boardFile, 'utf8'))
/**
 * Click the matching test control.
 * @param label - Control text or selector.
 * @returns A promise for the click.
 */
const click = (label) => page.getByText(label).first().click()
/**
 * Wait for the saved indicator.
 * @returns A promise that resolves when saving is complete.
 */
const saved = () =>
  page
    .locator('.status')
    .filter({ hasText: /Gespeichert$/ })
    .waitFor()
/**
 * Save a screenshot when capture is enabled.
 * @param label - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (label) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await saved()
  const original = await read()
  const initial = original.scenes.length
  assert(initial > 0)
  const scene = page.locator('article').first()
  await scene.locator('.frame').click()
  await page.locator('.editing + .editor .drawing').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const row = await scene.boundingBox()
  const canvas = await page.locator('.editor .drawing').boundingBox()
  assert(row.y >= 0 && row.y + row.height < canvas.y && canvas.y + canvas.height < 900)
  assert.equal(await scene.locator('.scene-title').inputValue(), original.scenes[0].title)
  assert.equal(await page.locator('.editing-stamp').count(), 1)
  assert(
    await scene
      .locator('.frame')
      .evaluate((el) =>
        getComputedStyle(el, '::after').backgroundImage.includes('repeating-linear-gradient'),
      ),
  )
  await shot('scene01-edit')
  await page.locator('.editor .drawing').click({ position: { x: 80, y: 50 } })
  await page.locator('.editor .drawing').click({ button: 'right' })
  await click('Änderungen verwerfen')
  await page.locator('.editor').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.editing-stamp').count(), 0)
  assert.deepEqual(await read(), original)
  console.log('Szenendaten, Schraffur und Verwerfen OK')
  await scene.locator('textarea').first().fill('Neuer Titel')
  await page.locator('.stamp').click()
  await saved()
  assert.equal((await read()).scenes[0].title, 'Neuer Titel')
  console.log('Inline-Eingabe und Speicherung OK')
  const external = await read()
  external.scenes[0].title = 'Extern geändert'
  await writeFile(boardFile, JSON.stringify(external))
  await page.waitForFunction(() => document.querySelector('.scene-title').value === 'Extern geändert')
  await scene.locator('textarea').first().focus()
  external.scenes[0].action = 'Externe Änderung'
  await writeFile(boardFile, JSON.stringify(external))
  await scene.locator('textarea').first().fill('Lokale Änderung')
  await click('Datei laden')
  await saved()
  assert.equal(await scene.locator('textarea').nth(1).inputValue(), 'Externe Änderung')
  console.log('Externe Änderung und Konfliktschutz OK')
  await scene.locator('.frame').click({ button: 'right' })
  await click('Darunter einfügen')
  await saved()
  assert.equal((await read()).scenes.length, initial + 1)
  await page.locator('.num').nth(1).click()
  await click('Skizze bearbeiten')
  const { drawing, dragMark } = await checkArtwork({ page, shot, click })
  const { inserted, marks } = await checkRows({
    dragMark,
    drawing,
    shot,
    click,
    saved,
    read,
    page,
    scene,
  })
  await checkTiming({ marks, saved, read, page, shot, click, inserted, errors })
} catch (err) {
  await shot('failed')
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
