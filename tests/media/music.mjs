import { startBrowser } from '../support/browser.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtemp, cp, rm, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-mp3-'))
const song = path.join(dir, 'Takttest.mp3')
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-f',
  'lavfi',
  '-i',
  'aevalsrc=0.25*sin(2*PI*440*t)*exp(-6*mod(t\\,0.5))+0.05*sin(2*PI*660*t):s=44100:d=29',
  '-ac',
  '2',
  song,
])
await cp('storyboard', dir, { recursive: true })
const boardFile = path.join(dir, 'board.json')
/**
 * Read the persisted test board.
 * @returns A promise resolving to the parsed storyboard.
 */
const read = async () => JSON.parse(await readFile(boardFile, 'utf8'))
const original = await read()
delete original.track
delete original.columns
original.offset = 0
original.scenes = original.scenes.slice(0, 4)
for (const [i, s] of original.scenes.entries()) {
  s.duration = [0.6, 2.4, 1, 6][i]
  s.lyrics = [
    'Der Wind trägt mich fort',
    'Über Dächer, über Gleise',
    'Nur ein Schritt',
    'Dann reise ich los',
  ][i]
}
await writeFile(boardFile, JSON.stringify(original))
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5392 })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1380, height: 940 } })
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
/**
 * Save a screenshot when capture is enabled.
 * @param label - Screenshot name.
 * @returns A promise that resolves on completion.
 */
const shot = async (label) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, label + '.png') })
}
/**
 * Click the matching test control.
 * @param text - Control text or selector.
 * @returns A promise for the click.
 */
const click = (text) => page.getByText(text).first().click()
const bar = page.locator('.trackbar')
const lane = page.locator('.scene .lane')
const cursor = page.locator('.scene .needle')
const status = page.locator('.status').filter({ hasText: /Gespeichert$/ })
/**
 * Seek inside a scene track cell.
 * @param i - Zero-based scene index.
 * @param ratio - Fractional position.
 * @returns A promise that resolves on completion.
 */
const seek = async (i, ratio) => {
  const area = await lane.nth(i).boundingBox()
  await lane.nth(i).click({ position: { x: area.width / 2, y: area.height * ratio } })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await status.waitFor()
  assert.equal(await page.locator('.scene .track, .scene .lyrics').count(), 0)
  await page.locator('.brand').click()
  const fc = page.waitForEvent('filechooser')
  await click('Musikspur laden')
  await (await fc).setFiles(song)
  await bar.locator('input').waitFor()
  await status.waitFor()
  const file = (await read()).track.file
  assert.deepEqual(await readFile(path.join(dir, 'audio', file)), await readFile(song))
  assert.equal(await lane.count(), 4)
  assert.equal(await page.locator('.lyrics textarea').count(), 4)
  assert.equal(await page.locator('.remainder .lane').count(), 1)
  await seek(0, 0.5)
  /**
   * Read the soundtrack slider.
   * @returns A promise for the playhead time.
   */
  const time = () => bar.locator('input').evaluate((input) => input.valueAsNumber)
  assert(Math.abs((await time()) - 0.3) < 0.025)
  await seek(1, 0.5)
  assert(Math.abs((await time()) - 1.8) < 0.025)
  const lyr = page.locator('.lyrics textarea').nth(1)
  await lyr.fill('Hinter den Gleisen wartet der Morgen.')
  await lyr.blur()
  await status.waitFor()
  await shot('music-sheet')
  await page.reload()
  await bar.locator('input').waitFor()
  assert.equal(await lyr.inputValue(), 'Hinter den Gleisen wartet der Morgen.')
  assert((await lane.first().locator('svg path').nth(1).getAttribute('d')).length > 100)
  console.log('MP3-Import, Wellenform, Zeitskalen und Lyrics OK')
  await bar.locator('.listen').click()
  await page.waitForFunction(() => Number(document.querySelector('.trackbar input').value) > 0.76)
  assert.equal(await lane.nth(1).locator('.needle').count(), 1)
  await page.keyboard.press('Space')
  const paused = await time()
  await page.waitForTimeout(170)
  assert.equal(await time(), paused)
  assert.equal(await cursor.count(), 1)
  await seek(2, 0.5)
  await page.locator('.preview').click()
  await page.locator('.player-top span').filter({ hasText: '03' }).waitFor()
  await page.locator('.player-top span').filter({ hasText: '04' }).waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.player').waitFor({ state: 'detached' })
  assert((await time()) >= 4)
  console.log('Cursorwechsel, Pause und Filmvorschau OK')
  await page.locator('.brand').click()
  const dl = page.waitForEvent('download')
  await click('Projekt exportieren')
  const result = await dl
  const pack = JSON.parse(await readFile(await result.path(), 'utf8'))
  assert.equal(pack.assets[file], await readFile(song, 'base64'))
  await bar.locator('.q-btn').click()
  await click('Musikspur entfernen')
  await bar.waitFor({ state: 'detached' })
  await status.waitFor()
  assert(!(await read()).track)
  await page.locator('input[accept=".json"]').setInputFiles(await result.path())
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await bar.locator('input').waitFor()
  await status.waitFor()
  assert.notEqual((await read()).track.file, file)
  assert.equal(await lyr.inputValue(), 'Hinter den Gleisen wartet der Morgen.')
  assert.deepEqual(errors, [])
  console.log('Projektdatei mit MP3 exportiert und wieder eingelesen')
  await page.locator('[data-column="lyrics"]').click({ button: 'right' })
  await click('Lyrics ausblenden')
  await status.waitFor()
  const picker = page.locator('input[accept*=".m4a"]')
  for (const [ext, codec] of [
    ['wav', 'pcm_s16le'],
    ['flac', 'flac'],
    ['ogg', 'libvorbis'],
    ['opus', 'libopus'],
    ['aiff', 'pcm_s16be'],
    ['wma', 'wmav2'],
    ['aac', 'aac'],
    ['m4a', 'alac'],
    ['M4A', 'aac'],
  ]) {
    const name = 'Test ' + codec + '.' + ext
    const input = path.join(dir, name)
    execFileSync('ffmpeg', ['-v', 'error', '-i', song, '-t', '2', '-c:a', codec, input])
    if (ext === 'M4A') {
      await page.locator('.headings').evaluate(
        (node, { name, data }) => {
          const dt = new DataTransfer()
          dt.items.add(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name))
          node.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt }))
        },
        { name, data: await readFile(input, 'base64') },
      )
    } else await picker.setInputFiles(input)
    await bar.getByText(name, { exact: true }).waitFor()
    await bar.locator('input').waitFor()
    await status.waitFor()
    const saved = await read()
    assert(saved.track.file.endsWith('.' + ext.toLowerCase()))
    assert.deepEqual(await readFile(path.join(dir, 'audio', saved.track.file)), await readFile(input))
    assert(!saved.columns.includes('lyrics'))
    assert((await lane.first().locator('svg path').nth(1).getAttribute('d')).length > 100)
    console.log(name, 'OK')
  }
  await bar.locator('.listen').click()
  await page.waitForFunction(() => Number(document.querySelector('.trackbar input').value) > 0.25)
  await page.keyboard.press('Space')
  await page.locator('.brand').click()
  const download = page.waitForEvent('download')
  await click('Projekt exportieren')
  const m4a = await (await download).path()
  await page.locator('.brand').click()
  await click('Neues Storyboard')
  await page.getByRole('button', { name: 'Neu anlegen' }).click()
  await status.waitFor()
  assert.deepEqual((await read()).columns, ['action', 'direction', 'sound'])
  await page.locator('input[accept=".json"]').setInputFiles(m4a)
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await bar.locator('input').waitFor()
  await status.waitFor()
  assert.equal(await lyr.count(), 0)
  assert.equal(await lane.count(), 4)
  assert.equal((await read()).scenes[1].lyrics, 'Hinter den Gleisen wartet der Morgen.')
  assert((await read()).track.file.endsWith('.m4a'))
  assert.deepEqual(errors, [])
  console.log('M4A-Wiedergabe und Spaltenauswahl nach Boardwechsel OK')
} catch (e) {
  await shot('failed-track')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
