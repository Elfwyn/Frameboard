import { checkTopicLinks } from './checkTopicLinks.mjs'
import { startBrowser } from '../../support/browser.mjs'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-handbook-'))
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const manual = JSON.parse(await readFile('src/handbook/handbook.json', 'utf8'))
await mkdir(path.join(dir, 'images'))
for (const s of board.scenes)
  await copyFile('storyboard/images/' + s.image, path.join(dir, 'images', s.image))
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5418 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(3800)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
/**
 * Locate a test element.
 * @param s - CSS selector.
 * @returns The matching locator.
 */
const q = (s) => page.locator(s).first()
/**
 * Click the matching test control.
 * @param s - Control text or selector.
 * @returns A promise for the click.
 */
const click = (s) => q(s).click()
/**
 * Simulate a keyboard shortcut.
 * @param k - Keyboard key or shortcut.
 * @returns A promise for the key press.
 */
const press = (k) => page.keyboard.press(k)
/**
 * Save a screenshot when capture is enabled.
 * @param label - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (label) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: path.join(process.env.SHOTS, 'help-' + label + '.png') })
}
/**
 * Verify the opened handbook topic and layout.
 * @param topic - Expected handbook topic.
 * @returns A promise that resolves on completion.
 */
const check = async (topic) => {
  await q('.handbook[open]').waitFor()
  const actual = await q('.handbook').getAttribute('data-topic')
  assert.equal(actual, topic)
  await page.locator('.handbook img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())))
  assert.equal(await q('.book-body').evaluate((el) => el.clientWidth >= el.scrollWidth), true, topic)
}
/**
 * Open contextual help and assert the target topic.
 * @param topic - Expected handbook topic.
 * @returns A promise that resolves on completion.
 */
const help = async (topic) => {
  await press('F1')
  await check(topic)
  await shot(topic)
  await press('Escape')
  await q('.handbook[open]').waitFor({ state: 'hidden' })
  console.log('F1', topic)
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await q('.scene').waitFor()
  await click('.brand')
  await click('.open-handbook')
  await check('contents')
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  const edition = await q('.handbook .directory .eyebrow').textContent()
  assert.equal(edition.replace(/\s+/g, ' ').trim(), `Frameboard / ${version}`)
  await page.waitForTimeout(300)
  await shot('contents')
  assert.equal(await page.locator('.toc button').count(), manual.length)
  assert.deepEqual(
    await page
      .locator('.toc h2')
      .evaluateAll((items) => items.map((el) => el.innerText.replace(/^\d+\s+/, ''))),
    [
      'Wie plane ich die Szenen?',
      'Wie sammle ich Bilder?',
      'Wie passe ich Szenen an Musik an?',
      'Wie bearbeite ich ein Bild?',
      'Wie kombiniere ich Bilder?',
      'Wie prüfe ich meinen Film?',
      'Wie gebe ich ein Projekt weiter?',
      'Probiere die Tutorials aus!',
      'Wie arbeite ich im LAN?',
      'Wie arbeite ich mit einer KI?',
      'Wo finde ich Hilfe?',
    ],
  )
  await click('.quick-start button:last-child')
  await check('firstSteps')
  for (const target of ['firstPictures', 'firstPreview', 'cutExercise', 'cameraExercise']) {
    await click('.hint button')
    await check(target)
  }
  await click('.book-tools .home')
  await click('.toc button')
  await q('.chapter-nav select').selectOption('spans')
  await check('spans')
  await click('.chapter-home')
  await check('scenes')
  for (const [i, p] of manual.entries()) {
    if (i) await press('ArrowRight')
    await check(p.key)
    assert.equal(await q('.handbook h1').textContent(), p.title)
    const steps = p.blocks.filter((block) => block[0] === 'steps').flatMap((block) => block[2])
    assert.equal(await page.locator('.steps li').count(), steps.length)
    if (['times', 'move', 'scenes', 'mask', 'index', 'firstPictures'].includes(p.key)) await shot(p.key)
  }
  for (const [term, target] of [
    ['LAN', 'lan'],
    ['LAN-Port', 'lanPort'],
    ['Einstellungen', 'lanPort'],
    ['37357', 'lanPort'],
    ['QR-Code', 'lan'],
    ['Stift', 'tablet'],
    ['Konflikt', 'draftSync'],
    ['Netzwerkzeitüberschreitung', 'lanTimeout'],
    ['Firewall', 'lanTimeout'],
    ['Audio Marker', 'rhythm'],
    ['Erste Schritte', 'firstSteps'],
    ['Neues Projekt', 'start'],
    ['Neues Storyboard', 'start'],
    ['Bild laden', 'crop'],
    ['Zeichnen oder Bild laden', 'crop'],
    ['Musikspur laden', 'music'],
    ['Speichern unter', 'save'],
    ['Tutorial', 'firstSteps'],
    ['MP4', 'share'],
    ['Vorschau als MP4', 'share'],
    ['MP4 exportieren', 'share'],
    ['Video exportieren', 'share'],
    ['Rechner wechseln', 'save'],
    ['Größe einer Figur', 'look'],
    ['Szenen teilen', 'cuts'],
  ]) {
    await press('Control+f')
    await q('.book-tools input').fill(term)
    await press('Enter')
    await check(target)
  }
  await press('Control+f')
  await page.keyboard.type('Zauberstab')
  await q('.results button').waitFor()
  await press('Enter')
  await check('wand')
  await page.setViewportSize({ width: 640, height: 480 })
  await press('Control+f')
  await page.keyboard.type(String(manual.find((p) => p.key === 'mark').page))
  await press('Enter')
  await check('mark')
  assert.equal(
    new Set(await page.locator('.handbook img').evaluateAll((imgs) => imgs.map((im) => im.src))).size,
    2,
  )
  await shot('small')
  await page.setViewportSize({ width: 1366, height: 900 })
  await click('.exit')
  await page.mouse.move(2, 2)
  await help('scenes')
  await q('.rail-tile').hover()
  await help('rail')
  await click('.scene .num')
  await q('.scene-commands').waitFor()
  await help('sceneMenu')
  await press('Escape')
  await q('.scene-commands').waitFor({ state: 'detached' })
  await q('.frame').click({ button: 'right' })
  await click('.adjust-image')
  await checkTopicLinks({ q, help, press, click, check, page, dir, errors, shot })
} catch (err) {
  await shot('failed')
  console.log(errors)
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
