import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { mkdtemp, mkdir, rm, readFile, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
const dir = await mkdtemp(path.join(tmpdir(), 'fb-video-test-'))
await mkdir(path.join(dir, 'images'))
const boardFile = path.join(dir, 'board.json')
const read = async () => JSON.parse(await readFile(boardFile, 'utf8'))
const input = JSON.parse(await readFile('storyboard/board.json', 'utf8'))
await writeFile(
  boardFile,
  JSON.stringify({ title: 'Video', scenes: [{ ...input.scenes[0], image: '', marks: [] }] }),
)
const name = 'VFR · Cut 01.mp4'
const file = path.join(dir, name)
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', ...args], { maxBuffer: 24 * 1024 * 1024 })
ff([
  '-f',
  'lavfi',
  '-i',
  'testsrc2=size=480x270:rate=25:duration=4',
  '-vf',
  "select='lt(n,40)+not(mod(n,2))'",
  '-fps_mode',
  'vfr',
  '-c:v',
  'libx264',
  file,
])
const png = (index) =>
  ff([
    '-i',
    file,
    '-vf',
    'select=eq(n\\,' + index + ')',
    '-frames:v',
    '1',
    '-compression_level',
    '3',
    '-c:v',
    'png',
    '-f',
    'image2pipe',
    'pipe:1',
  ])
process.env.FRAMEBOARD_DIR = dir
const server = await createServer({ server: { port: 5395 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(7500)
await page.addInitScript(() => {
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.getChannelData(0).some((sample) => Math.abs(sample) > 0.001))
      window.startedClipSound = true
    return start.apply(this, args)
  }
})
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 200))
})
const find = (s) => page.locator(s)
const status = () => find('.status').filter({ hasText: 'Gespeichert' }).waitFor()
const pick = async (button, src = file) => {
  const wait = page.waitForEvent('filechooser')
  await button.click()
  await (await wait).setFiles(src)
}
const expectFrame = async (n) => {
  await page.waitForFunction(
    (n) =>
      Number(document.querySelector('.frame-number')?.value) === n &&
      document.querySelector('.clip-preview img[data-loaded="true"]')?.naturalWidth > 0,
    n,
  )
}
const key = (k) => page.keyboard.press(k)
const shot = async (label) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await status()
  await find('.switch-view').click()
  await pick(find('.video-add'))
  await expectFrame(1)
  await find('.clip-preview img').hover()
  await page.mouse.wheel(0, 100)
  await expectFrame(2)
  await page.mouse.wheel(0, -100)
  await expectFrame(1)
  await key('Shift+ArrowRight')
  await expectFrame(11)
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const first = (await read()).gallery[0]
  assert.deepEqual(first.video, {
    file: name,
    bytes: (await stat(file)).size,
    frame: 11,
    timeUs: 400000,
  })
  assert.deepEqual(await readFile(path.join(dir, 'images', first.image)), png(10))
  console.log('Framegenauer PNG-Vergleich, Mausrad und Quelle OK')
  const play = find('.clip-play')
  const frameNumber = async () => Number(await find('.frame-number').inputValue())
  await play.click()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 27)
  await play.click()
  const paused = await frameNumber()
  assert(paused > 27 && paused < 70)
  await page.waitForTimeout(220)
  assert.equal(await frameNumber(), paused)
  await key('KeyK')
  await page.waitForFunction(
    (n) => Number(document.querySelector('.frame-number').value) > n + 2,
    paused,
  )
  await find('.clip-preview').click()
  assert.equal(await play.getAttribute('aria-pressed'), 'false')
  await key('KeyK')
  await page.mouse.wheel(0, 100)
  await page.waitForFunction(
    () => document.querySelector('.clip-play')?.getAttribute('aria-pressed') === 'false',
  )
  console.log('Play/Pause ab gewähltem Bild, Weiter ab Pause und Mausrad OK')
  const box = await find('.clip-seek input').boundingBox()
  await page.mouse.move(box.x + 10, box.y + 13)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.72, box.y + 13, { steps: 10 })
  await page.mouse.up()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 50)
  await find('.clip-time').fill('00:00:02.080000')
  await key('Enter')
  await expectFrame(47)
  await key('ArrowRight')
  await expectFrame(48)
  assert.equal(await find('.clip-time').inputValue(), '00:00:02.160000')
  await find('.filmstrip button').nth(3).click()
  await expectFrame(47)
  await shot('video-scrub')
  await find('.grab').click()
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const second = (await read()).gallery[1]
  assert.equal(second.video.timeUs, 2080000)
  assert.deepEqual(await readFile(path.join(dir, 'images', second.image)), png(46))
  await key('End')
  await expectFrame(70)
  await key('ArrowRight')
  await expectFrame(70)
  await key('Home')
  await expectFrame(1)
  console.log('Zeitleiste, Nachbarbilder, variable Bildrate und Videoränder OK')
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  await find('.caption input').last().fill('Umbenannt')
  await find('.caption input').last().blur()
  await status()
  await page.reload()
  await status()
  await find('.switch-view').click()
  await find('.video-badge').nth(1).waitFor()
  assert.match(
    await find('.video-badge').last().getAttribute('title'),
    /VFR · Cut 01.mp4 · Frame 47 · 00:00:02.080000/,
  )
  await shot('video-gallery')
  await find('.sheet-image').last().click()
  await find('.video-credit').filter({ hasText: 'Frame 47' }).waitFor()
  await key('Escape')
  await find('.lightbox').waitFor({ state: 'detached' })
  await find('.concept').last().click({ button: 'right' })
  await pick(page.getByText('Im Quellvideo finden …'))
  await expectFrame(47)
  await find('.ruler span').nth(1).waitFor()
  assert.equal(await find('.grab').isDisabled(), true)
  await find('.clip-title button').click()
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Film-Icon, Metadaten nach Umbenennen und Wiederfinden OK')
  const ts = path.join(dir, 'camera.ts')
  ff([
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=480x270:rate=24000/1001:duration=2',
    '-f',
    'lavfi',
    '-i',
    'sine=duration=2',
    '-c:v',
    'libx264',
    ts,
  ])
  await pick(find('.video-add'), ts)
  await expectFrame(1)
  await key('End')
  await expectFrame(48)
  await key('Home')
  await expectFrame(1)
  const sound = page.waitForResponse((r) => r.request().headers()['x-action'] === 'sound')
  await play.click()
  assert((await (await sound).text()).length > 10000)
  await expectFrame(48)
  assert.equal(await page.evaluate(() => window.startedClipSound), true)
  assert.equal(await play.getAttribute('aria-pressed'), 'false')
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const transport = (await read()).gallery.at(-1)
  assert.equal(transport.video.frame, 48)
  assert.equal(transport.video.file, 'camera.ts')
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Transportstream mit späterem Videostart OK')
  const library = path.join(dir, 'Serien')
  const season = path.join(library, 'Staffel 1')
  await mkdir(season, { recursive: true })
  const meta = path.join(dir, 'metadata.txt')
  await writeFile(
    meta,
    `;FFMETADATA1
[CHAPTER]
TIMEBASE=1/1000
START=0
END=1450
title=Ankunft
[CHAPTER]
TIMEBASE=1/1000
START=1450
END=2080
title=Zug | 出発
[CHAPTER]
TIMEBASE=1/1000
START=2080
END=3880
`,
  )
  const episode = path.join(season, 'Folge 2.mkv')
  ff(['-i', file, '-i', meta, '-map', '0:v', '-map_chapters', '1', '-c', 'copy', episode])
  await writeFile(path.join(season, 'Folge 10.mp4'), await readFile(file))
  await writeFile(path.join(season, 'cover.jpeg'), Buffer.from('ignored'))
  await pick(find('.folder-add'), library)
  await find('.library-title').nth(1).waitFor()
  assert.equal(await find('.library-title').count(), 2)
  assert.equal(await find('.library-title b').first().textContent(), 'Folge 2.mkv')
  await page.waitForTimeout(330)
  await shot('video-library')
  await find('.video-library input').fill('staffel 2.mkv')
  await find('.library-title').click()
  await expectFrame(1)
  await find('.chapter-track button').nth(2).waitFor()
  assert.equal(await find('.chapter-track button').count(), 3)
  await key('PageDown')
  await expectFrame(38)
  assert.equal(await find('.clip-time').inputValue(), '00:00:01.480000')
  await key('PageUp')
  await expectFrame(1)
  await find('.chapter-select').click()
  const menu = find('.chapter-options')
  await menu.locator('.q-item').nth(2).waitFor()
  assert.equal(await menu.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(37, 38, 37)')
  assert.equal(
    await menu
      .locator('.q-item')
      .last()
      .evaluate((el) => getComputedStyle(el).color),
    'rgb(255, 252, 240)',
  )
  await page.waitForTimeout(300)
  await shot('video-chapter-menu')
  await menu.locator('.q-item').nth(2).click()
  await menu.waitFor({ state: 'hidden' })
  await expectFrame(47)
  await find('.chapter-track button').nth(1).click()
  await expectFrame(38)
  await shot('video-chapter')
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const chapter = (await read()).gallery.at(-1)
  assert.equal(chapter.video.chapter, 2)
  assert.equal(chapter.video.chapterTitle, 'Zug | 出発')
  assert.equal(chapter.video.relative, 'Staffel 1/Folge 2.mkv')
  assert.deepEqual(await readFile(path.join(dir, 'images', chapter.image)), png(37))
  await find('.browse-titles').click()
  assert.equal(await find('.video-library input').inputValue(), 'staffel 2.mkv')
  await find('.video-library input').fill('')
  await find('.library-title').nth(1).click()
  await expectFrame(1)
  assert.equal(await find('.chapter-controls').count(), 0)
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  await find('.video-badge')
    .last()
    .filter({ has: find('i') })
    .waitFor()
  assert.match(await find('.video-badge').last().getAttribute('title'), /Kapitel 2/)
  console.log('Ordnerauswahl, Suche, MKV-Kapitel, Frame und Titelwechsel OK')

  await find('.brand').click()
  const download = page.waitForEvent('download')
  await page.getByText('Projekt exportieren').first().click()
  const packed = await (await download).path()
  await find('input[accept=".json"]').setInputFiles(packed)
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await find('.scene').first().waitFor()
  await status()
  const restored = await read()
  assert.deepEqual(restored.gallery.at(-1).video, chapter.video)
  assert.deepEqual(restored.gallery[1].video, second.video)
  assert.notEqual(restored.gallery[1].image, second.image)
  assert.equal(restored.gallery[1].title, 'Umbenannt')
  console.log('Quellinformationen nach Projekttransfer OK')
  const plan = await page.evaluate(async ({ gallery, scenes }) => {
    const { cutPlan } = await import('/src/cutPlan.ts')
    const a = gallery[1],
      b = gallery.at(-1)
    return cutPlan({
      offset: 0.5,
      gallery: [a],
      videoSources: { [b.image]: b.video },
      scenes: [
        {
          ...scenes[0],
          id: 'a',
          image: a.image,
          duration: 1.75,
          transition: 'Überblendung',
          transitionDuration: 0.65,
        },
        {
          ...scenes[0],
          id: 'b',
          image: b.image,
          duration: 0.24,
          transition: 'Schnitt',
          marks: [
            { type: 'pip', layer: { source: 'a' } },
            { type: 'mask', layer: { image: a.image, hidden: true } },
          ],
        },
        { ...scenes[0], id: 'c', image: '', duration: 2, transition: 'Wischblende links' },
      ],
    })
  }, restored)
  assert.deepEqual(
    plan.map((s) => [s.startUs, s.durationUs, s.headUs, s.tailUs]),
    [
      [500000, 1750000, 0, 650000],
      [2250000, 240000, 650000, 0],
      [2490000, 2000000, 0, 0],
    ],
  )
  assert.deepEqual(plan[1].clips, [
    { role: 'main', source: chapter.video },
    { role: 'pip-1', source: second.video },
  ])
  assert.deepEqual(plan[2].clips, [])
  console.log('Schnittplan mit Blenden, kurzen Szenen und Videoebenen OK')
  await find('.switch-view').click()
  await pick(find('.video-add'))
  await expectFrame(1)
  await key('Shift+ArrowRight')
  await key('Shift+ArrowRight')
  await expectFrame(21)
  await play.click()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 25)
  await play.click()
  const freeze = await frameNumber()
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const still = (await read()).gallery.at(-1)
  assert.equal(still.video.frame, freeze)
  assert.deepEqual(await readFile(path.join(dir, 'images', still.image)), png(freeze - 1))
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Tonspur und pixelgenauer Export des pausierten Bilds OK')
  assert.deepEqual(errors, [])
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(-800))
  await shot('video-error')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
