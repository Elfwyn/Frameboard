import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-handbook-'))
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const manual = JSON.parse(await readFile('src/handbook.json', 'utf8'))
await mkdir(path.join(dir, 'images'))
for (const s of board.scenes)
  await copyFile('storyboard/images/' + s.image, path.join(dir, 'images', s.image))
await writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5418 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(3800)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
const q = (s) => page.locator(s).first()
const click = (s) => q(s).click()
const press = (k) => page.keyboard.press(k)
const shot = async (label) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: path.join(process.env.SHOTS, 'help-' + label + '.png') })
}
const check = async (topic) => {
  await q('.handbook[open]').waitFor()
  const actual = await q('.handbook').getAttribute('data-topic')
  assert.equal(actual, topic)
  await page.locator('.handbook img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())))
  assert.equal(await q('.book-body').evaluate((el) => el.clientWidth >= el.scrollWidth), true, topic)
}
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
  await q('.image-dialog').waitFor()
  await help('look')
  await press('Escape')
  await q('.image-dialog').waitFor({ state: 'detached' })
  await q('.frame').click({ button: 'right' })
  await click('.edit-strip')
  await q('.asset-dialog').waitFor()
  await help('spans')
  await press('Escape')
  await q('.asset-dialog').waitFor({ state: 'detached' })
  await click('.timestamp input')
  await help('times')
  await click('.action textarea')
  await help('notes')
  await click('.frame')
  await help('editor')
  await click('.layers-tab')
  await help('manage')
  await q('.layer-panel').waitFor()
  await click('.layers-tab')
  const context = () => q('.drawing').click({ button: 'right', position: { x: 50, y: 110 } })
  await context()
  await click('.open-handbook')
  await check('editor')
  await press('Escape')
  await page.waitForTimeout(300)
  await context()
  await page.getByText('Bild zuschneiden').first().click()
  await q('.accept-crop').waitFor()
  await help('crop')
  await q('.accept-crop').waitFor()
  await press('Escape')
  await q('.gallery-tab').hover()
  await q('.gallery-strip button').click({ button: 'right' })
  await click('[data-source-tool=wand]')
  await q('.wand-stage canvas').waitFor()
  await page.mouse.move(4, 4)
  await help('wand')
  await q('.wand-stage').waitFor()
  await press('Escape')
  await context()
  await click('.camera-menu')
  await q('[data-help-panel=cue]').waitFor()
  await help('cue')
  await page.mouse.click(10, 10)
  await page.waitForTimeout(300)
  await press('r')
  await q('.player').waitFor()
  await help('preview')
  await q('.player').waitFor()
  const pos = await q('.controls span').textContent()
  await page.waitForTimeout(350)
  assert.equal(await q('.controls span').textContent(), pos)
  await press('Escape')
  await q('.editor').waitFor()
  await click('.done')
  await click('.switch-view')
  await q('.gallery').waitFor()
  await help('gallery')
  const film = path.join(dir, 'test.mkv')
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=s=320x180:r=25:d=8',
    '-threads',
    '2',
    '-c:v',
    'libx264',
    film,
  ])
  const chooser = page.waitForEvent('filechooser')
  await click('.video-add')
  await (await chooser).setFiles(film)
  await q('.clip-preview img[data-loaded=true]').waitFor()
  await press('k')
  await page.waitForTimeout(400)
  await help('mark')
  await q('.scrubber').waitFor()
  const frame = await q('.frame-number').inputValue()
  await page.waitForTimeout(400)
  assert.equal(await q('.frame-number').inputValue(), frame)
  await press('Escape')
  await q('.scrubber').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('All handbook pages, menu, search, F1, Escape, playback and draft preservation OK')
} catch (err) {
  await shot('failed')
  console.log(errors)
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
