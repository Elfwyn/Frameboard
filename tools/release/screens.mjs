import { locale, ui } from './capture-locale.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-doku-'))
const out = path.resolve('tmp/pdfs')
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
await mkdir(path.join(dir, 'images'))
for (const s of board.scenes)
  await copyFile('storyboard/images/' + s.image, path.join(dir, 'images', s.image))
const save = () => writeFile(path.join(dir, 'board.json'), JSON.stringify(board))
await save()
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5419 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({
  locale,
  viewport: { width: 1366, height: 900 },
  deviceScaleFactor: 1.35,
})
page.setDefaultTimeout(10000)
const q = (s) => page.locator(s).first()
const key = (k) => page.keyboard.press(k)
const wait = async () => {
  await q('.frame img').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(430)
}
const capture = async (name, selector) => {
  await page.waitForTimeout(390)
  const opts = { path: out + '/' + name + '.png', animations: 'disabled' }
  await (selector ? q(selector) : page).screenshot(opts)
  console.log(name)
}
const context = () => q('.drawing').click({ button: 'right', position: { x: 44, y: 130 } })
const choose = async (button, file) => {
  const fc = page.waitForEvent('filechooser')
  await button.click()
  await (await fc).setFiles(path.resolve(out, 'Beispiele', file))
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await wait()
  await capture('blatt')
  await q('.headings [data-column=action]').click({ button: 'right' })
  await capture('spalten', '.columns-menu')
  await key('Escape')
  await q('.switch-view').click()
  await capture('galerie')
  await choose(q('.video-add'), 'Probefilm.mkv')
  await q('.clip-preview img[data-loaded=true]').waitFor()
  await q('.frame-number').fill('126')
  await key('Enter')
  await page.waitForFunction(
    () =>
      Number(document.querySelector('.frame-number').value) === 126 &&
      document.querySelector('.clip-preview img[data-loaded=true]'),
  )
  await page.waitForTimeout(750)
  await capture('video')
  await q('.grab').click()
  await q('.grab').filter({ hasText: ui.grabbed }).waitFor()
  await key('Escape')
  await q('.scrubber').waitFor({ state: 'detached' })
  await capture('video-karte', '.concept:last-of-type')
  await q('.switch-view').click()
  await q('.frame').click()
  await q('.gallery-tab').hover()
  await capture('lasche')
  await q('.drawing').hover()
  await capture('entwurf', '.editor')
  await q('.drawing').hover()
  await context()
  await q('.filter-menu').click()
  await capture('filter')
  await q('[data-filter=sketch]').click()
  await q('.filter-menu').waitFor({ state: 'detached' })
  await capture('kanten', '.drawing')
  await key('Control+z')
  await context()
  await page.getByText(ui.cropImage).first().click()
  await q('.accept-crop').waitFor()
  await q('.drawing').hover({ position: { x: 760, y: 300 } })
  await page.mouse.wheel(0, -242)
  await capture('zuschnitt')
  await key('Escape')
  await q('.done').click()
  await q('.brand').click()
  await choose(page.getByText(ui.loadTrack).first(), 'Taktspur.mp3')
  await q('.trackbar input').waitFor()
  await page
    .locator('.lyrics textarea')
    .nth(0)
    .fill(locale === 'en-GB' ? 'First line of the song' : 'Erste Gesangszeile')
  await page
    .locator('.lyrics textarea')
    .nth(1)
    .fill(locale === 'en-GB' ? 'Second line of the song' : 'Zweite Gesangszeile')
  await page.locator('.lyrics textarea').nth(1).blur()
  await page
    .locator('.scene .lane')
    .nth(1)
    .click({ position: { x: 35, y: 70 } })
  await page.mouse.move(10, 40)
  await capture('musik')
  // Load the exercise through the normal importer to catch broken portable files.
  await q('input[accept=".json"]').setInputFiles(
    path.join(out, 'Beispiele', 'Am Gleis im Takt.frameboard.json'),
  )
  await page.getByRole('button', { name: ui.open, exact: true }).click()
  await q('.open-rhythm').click()
  await page.locator('.wave .marker').nth(4).waitFor()
  const wave = await q('.wave').boundingBox()
  await page.mouse.click(wave.x + (wave.width * 4.5) / 18, wave.y + wave.height * 0.52)
  await capture('rhythmus')
  await q('.propose').click()
  await q('.options input[type=number]').fill('120')
  await q('.options select').selectOption('4')
  await q('.options .q-btn').click()
  await page.mouse.move(20, 40)
  await capture('vorschlag')
  await key('Escape')
  await q('.rhythm').waitFor({ state: 'detached' })
  await page
    .locator('.scene')
    .nth(1)
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await capture('spuren')
  await page.locator('.asset-bar[data-slot="1"]').nth(1).click()
  await capture('bereich', '.asset-dialog')
  await key('Escape')
  await q('.asset-dialog').waitFor({ state: 'detached' })
  await page.locator('.frame').nth(1).click()
  await q('.layers-tab').click()
  await page.locator('.level').nth(1).waitFor()
  await page.mouse.move(12, 40)
  await capture('geteilt', '.editor')
  await q('.cancel-edit').click()
  await page.locator('.frame').nth(1).click({ button: 'right' })
  await q('.adjust-image').click()
  await q('.image-rotation').fill('-8')
  await q('.opacity-percent').fill('34.5')
  await key('Enter')
  await q('.mirrorX').click()
  await capture('bildwerte', '.image-dialog')
  await key('Escape')
  await q('.image-dialog').waitFor({ state: 'detached' })
  await q('.open-rhythm').click()
  await page.locator('.wave .marker').nth(4).waitFor()
  await capture('schnitte')
  await key('Escape')
  await q('.rhythm').waitFor({ state: 'detached' })
  // A larger storyboard for the navigation example, using only the same drawings.
  const shots = board.scenes
  board.scenes = Array.from({ length: 60 }, (_, i) => ({ ...shots[i % 4], id: 'shot-' + i }))
  await save()
  await page.reload()
  await wait()
  await q('.rail-counter input').fill('34')
  await key('Enter')
  await page.waitForTimeout(1200)
  await q('#rail-33').hover()
  await capture('leiste')
  board.scenes = shots
  await save()
  await page.reload()
  await wait()
  board.scenes[0].cameraCue = { from: 0.2, to: 0.8 }
  board.scenes[0].marks = [
    { type: 'start', color: '#168463', width: 5, a: [32, 18], b: [1248, 702] },
    { type: 'zoom', color: '#168463', width: 5, a: [696, 102], b: [1272, 426] },
    { type: 'note', color: '#215cc5', width: 6, a: [180, 100], b: [440, 178] },
  ]
  await save()
  await page.reload()
  await wait()
  await q('.frame').click()
  await capture('kamera', '.drawing')
  await context()
  await q('.camera-menu').click()
  await capture('timing', '.cue-fields')
  await key('Escape')
  await key('Escape')
  await q('.done').click()
  delete board.scenes[0].cameraCue
  board.scenes[0].duration = 4
  board.scenes[0].marks = [
    {
      type: 'split',
      a: [650, 0],
      b: [460, 720],
      color: '#974887',
      width: 3,
      layer: { source: 'blick', framing: 'centreCrop' },
    },
    {
      type: 'pip',
      a: [58, 452],
      b: [450, 672],
      color: '#974887',
      width: 3,
      layer: { source: 'ticket', framing: 'centreCrop', entry: 'fadeBoth', from: 0.25, to: 0.75 },
    },
  ]
  await save()
  await page.reload()
  await wait()
  await q('.frame').click()
  await capture('montage', '.drawing')
  // Give the layer popup room to display all timing fields in the illustration.
  await page.setViewportSize({ width: 1366, height: 1700 })
  await context()
  await q('.montage-menu').click()
  await page.locator('.layer-row').last().click()
  await q('.layer-fields .opacity-percent').fill('60')
  await key('Enter')
  await capture('ebene', '.layer-fields')
  for (let n = 0; n < 3; n++) await key('Escape')
  await page.setViewportSize({ width: 1366, height: 900 })
  await key('r')
  await q('.player').waitFor()
  await page.waitForTimeout(1400)
  await key('Space')
  await capture('player')
} catch (e) {
  await capture('error')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
