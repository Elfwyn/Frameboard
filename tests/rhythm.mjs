import { chromium } from 'playwright'
import { createServer } from 'vite'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const dir = await mkdtemp(path.join(tmpdir(), 'rhythm-'))
process.env.FRAMEBOARD_DIR = dir
await mkdir(path.join(dir, 'audio'))
await mkdir(path.join(dir, 'images'))
const song = 'beat.wav'
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-f',
  'lavfi',
  '-i',
  'aevalsrc=0.8*sin(2*PI*440*t)*exp(-80*mod(t\\,0.5)):s=44100:d=12',
  path.join(dir, 'audio', song),
])
const file = path.join(dir, 'board.json')
const read = async () => JSON.parse(await readFile(file, 'utf8'))
const pixel =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4////fwAJ+wP9KobjigAAAABJRU5ErkJggg=='
await writeFile(path.join(dir, 'images', 'x.png'), Buffer.from(pixel, 'base64'))
const original = {
  title: 'Beats',
  track: { label: song, file: song },
  offset: 0,
  scenes: [1, 2].map((n) => ({
    id: 's' + n,
    image: 'x.png',
    title: 'Scene ' + n,
    action: 'Action',
    direction: '',
    acting: '',
    mood: '',
    lighting: '',
    effects: '',
    music: '',
    lyrics: 'Line ' + n,
    shot: '',
    camera: 'Statisch',
    sound: '',
    dialogue: 'Text',
    duration: 6,
    transition: 'Überblendung',
    transitionDuration: 0.3,
    marks: [],
  })),
  gallery: [
    {
      id: 'one',
      image: 'x.png',
      title: 'A',
      video: { file: 'test.mkv', bytes: 123, frame: 1, timeUs: 0 },
    },
  ],
}
await writeFile(file, JSON.stringify(original))
const server = await createServer({ server: { port: 5398, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1280, height: 840 } })
page.setDefaultTimeout(7500)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const wave = page.locator('.wave')
const markers = page.locator('.wave .marker')
const dialog = page.locator('.q-dialog')
const saved = async () => {
  await page.locator('.mast small').filter({ hasText: 'Gespeichert' }).waitFor()
  return read()
}
const confirm = async (label) => {
  await dialog.getByRole('button', { name: label, exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  return saved()
}
const help = async (target, topic) => {
  await target.hover()
  await page.keyboard.press('F1')
  await page.locator('.handbook[open][data-topic="' + topic + '"]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.handbook[open]').waitFor({ state: 'hidden' })
}
const getTime = () => page.locator('.trackbar input').evaluate((n) => n.valueAsNumber)
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.open-rhythm').click()
  await wave.waitFor()
  await help(wave, 'rhythm')
  await help(page.locator('.bar.actions'), 'cuts')
  assert.match(await page.locator('.strip').first().getAttribute('title'), /^01 · Scene 1$/)
  const box = await wave.boundingBox()
  const x = (t) => box.x + (box.width * t) / 12
  const y = box.y + 80
  await page.mouse.click(x(1), y, { button: 'right' })
  await page.mouse.click(x(1.5), y)
  assert.equal(await getTime(), 1)
  await page.mouse.down()
  await page.mouse.move(x(2), y)
  await page.mouse.up()
  assert.equal(await markers.count(), 0)
  await page.keyboard.press('m')
  await page.keyboard.press('m')
  assert.deepEqual((await saved()).track.markers, [2])
  await page.mouse.down()
  await page.mouse.move(x(3), y, { steps: 10 })
  await page.mouse.up()
  assert.deepEqual((await saved()).track.markers, [3])
  await page.keyboard.press('ArrowRight')
  assert.deepEqual((await saved()).track.markers, [3.01])
  await page.keyboard.press('Control+z')
  assert.deepEqual((await saved()).track.markers, [3])
  await page.keyboard.press('Control+z')
  assert.deepEqual((await saved()).track.markers, [2])
  await page.keyboard.press('Control+Shift+z')
  assert.deepEqual((await saved()).track.markers, [3])
  await page.mouse.move(x(4), y)
  await page.keyboard.press('r')
  await page.locator('.play[aria-label="Musik pausieren"]').waitFor()
  assert((await getTime()) >= 3.24 && (await getTime()) < 4)
  await page.locator('.play[aria-label="Musik abspielen"]').waitFor()
  assert.equal(await getTime(), 4)
  await page.mouse.move(x(3), y)
  const before = await markers.boundingBox()
  await page.mouse.wheel(0, -200)
  await page.waitForFunction(() => document.querySelector('.zoom').textContent !== '1×')
  assert(Math.abs((await markers.boundingBox()).x - before.x) < 2)
  await page.mouse.move(x(8), y)
  await page.mouse.down()
  await page.mouse.move(x(7), y, { steps: 5 })
  await page.mouse.up()
  assert(Math.abs((await markers.boundingBox()).x - before.x + box.width / 12) < 2)
  assert.equal(await getTime(), 4)
  assert.deepEqual((await saved()).track.markers, [3])
  await page.locator('.zoom').click()
  await page.mouse.click(x(6.25), y, { button: 'right' })
  assert.deepEqual((await saved()).track.markers, [3])
  await page.mouse.move(x(9), y)
  await page.keyboard.press('Space')
  await page.waitForTimeout(100)
  await page.keyboard.press('m')
  assert.equal(await page.locator('.play[aria-label="Musik pausieren"]').count(), 1)
  await page.keyboard.press('Space')
  const tapped = (await saved()).track.markers[1]
  assert(tapped > 6.25 && tapped < 7)
  await page.keyboard.press('Control+z')
  await page.mouse.move(x(6.25), y)
  await page.keyboard.press('m')
  await page.locator('.align').click()
  let b = await confirm('Schnitte ausrichten')
  assert.deepEqual(
    b.scenes.map((s) => s.duration),
    [6.25, 5.75],
  )
  await page.locator('.split-at').click()
  b = await confirm('Szenen teilen')
  assert.deepEqual(
    b.scenes.map((s) => s.duration),
    [3, 3.25, 5.75],
  )
  assert.deepEqual(
    b.scenes.map((s) => s.lyrics),
    ['Line 1', '', 'Line 2'],
  )
  assert.equal(b.scenes[1].videoOffset, 3)
  assert.equal(b.scenes[0].transition, 'Schnitt')
  assert.equal(b.scenes[1].transition, 'Überblendung')
  assert.equal(b.scenes[1].image, 'x.png')
  assert.equal(await page.locator('.split-at').isDisabled(), true)
  await page.locator('.generate').click()
  b = await confirm('Neue Szenen')
  assert.deepEqual(
    b.scenes.map((s) => s.duration),
    [3, 3.25, 5.75],
  )
  assert(b.scenes.every((s) => !s.image && !s.title))
  await page.keyboard.press('Control+z')
  assert.equal((await saved()).scenes[1].videoOffset, 3)
  await page.locator('.propose').click()
  await help(page.locator('.bar.options'), 'beats')
  assert.equal(await page.locator('.options input[type=number]').inputValue(), '120')
  assert((await page.locator('.suggestion').count()) >= 4)
  await page.locator('.options select').selectOption('1')
  const near = page.locator('.options input[type=checkbox]')
  await near.check()
  assert.equal(await page.locator('.suggestion').count(), 1)
  await near.uncheck()
  await page.locator('.options .q-btn').last().click()
  const beatList = (await saved()).track.markers
  assert(beatList.length >= 23)
  await page.keyboard.press('Escape')
  await page.locator('.rhythm').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.lane .beat').count(), beatList.length)
  await page.locator('.brand').click()
  const download = page.waitForEvent('download')
  await page.getByText('Projekt exportieren').first().click()
  const pack = await (await download).path()
  await page.locator('input[accept=".json"]').setInputFiles(pack)
  await dialog.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  await page.locator('.open-rhythm').click()
  assert.deepEqual((await saved()).track.markers, beatList)
  assert.equal(await markers.count(), beatList.length)
  await page.mouse.click(x(3), y)
  await page.keyboard.press('Delete')
  assert.equal((await saved()).track.markers.length, beatList.length - 1)
  await page.reload()
  await page.locator('.open-rhythm').click()
  assert.equal(await markers.count(), beatList.length - 1)
  assert.deepEqual(errors, [])
  console.log('Rhythm, wheel anchor, audition, undo, split, alignment, generation and transfer OK')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
