import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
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
const server = await createServer({ server: { port: 5379, open: false } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ locale: 'de-DE', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(4500)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
const boardFile = path.join(dir, 'board.json')
const read = async () => JSON.parse(await readFile(boardFile, 'utf8'))
const click = (label) => page.getByText(label).first().click()
const saved = () =>
  page
    .locator('.status')
    .filter({ hasText: /Gespeichert$/ })
    .waitFor()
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
  await page.locator('.editor input[type=file]').first().setInputFiles('src-tauri/icons/icon.png')
  await page.locator('.drawing img').waitFor()
  const drawing = page.locator('.drawing')
  await shot('editor-clean')
  await drawing.click({ button: 'right', position: { x: 120, y: 85 } })
  await click('Text einfügen')
  await page.locator('#markText').waitFor()
  await page.keyboard.type('Nebel')
  await page.keyboard.press('Enter')
  const bounds = await drawing.boundingBox()
  async function dragMark(keys, x, y, dx = 280, dy = 140, button = 'left') {
    for (const key of keys) await page.keyboard.down(key)
    await page.mouse.move(bounds.x + x, bounds.y + y)
    await page.mouse.down({ button })
    await page.mouse.move(bounds.x + x + dx, bounds.y + y + dy, { steps: 10 })
    await page.mouse.up({ button })
    for (const key of [...keys].reverse()) await page.keyboard.up(key)
  }
  await dragMark([], 40, 40)
  await drawing.click({ button: 'right', position: { x: 420, y: 170 } })
  await click('Auswählen')
  await drawing.locator('g[data-mark="1"] polyline[vector-effect]').waitFor()
  await dragMark([], 600, 80, 120, 45)
  assert.equal(await drawing.locator('[data-mark]').count(), 2)
  // Click slightly off the centre of the thin pen line.
  await drawing.click({ position: { x: 180, y: 116 } })
  assert.equal(await drawing.locator('.selected-mark').getAttribute('data-mark'), '1')
  await page.keyboard.press('Delete')
  assert.equal(await drawing.locator('[data-mark]').count(), 1)
  assert.equal(await drawing.locator('text').textContent(), 'Nebel')
  await page.keyboard.press('Control+z')
  assert.equal(await drawing.locator('[data-mark]').count(), 2)
  await page.keyboard.press('v')
  assert.equal(await drawing.locator('.selected-mark').count(), 0)
  assert.equal(await drawing.locator('polyline').count(), 1)
  console.log('Auswahl ohne Zeichnen, Entf und Rückgängig OK')
  await dragMark(['Shift'], 80, 220)
  assert.equal(await drawing.locator('[data-mark="2"]').getAttribute('stroke'), '#e53e36')
  await dragMark(['Alt'], 250, 320)
  assert.equal(await drawing.locator('[data-mark="3"]').getAttribute('stroke'), '#215cc5')
  const art = page.locator('.artwork')
  const anchor = [bounds.x + 215, bounds.y + 202]
  await page.mouse.move(...anchor)
  await page.mouse.wheel(0, -340)
  await page.waitForFunction(
    () =>
      document.querySelector('.artwork').getBoundingClientRect().width >
      document.querySelector('.drawing').clientWidth * 1.5,
  )
  const enlarged = await art.boundingBox()
  for (const [k, d, size] of [
    [0, 'x', 'width'],
    [1, 'y', 'height'],
  ]) {
    assert(
      Math.abs((anchor[k] - bounds[d]) / bounds[size] - (anchor[k] - enlarged[d]) / enlarged[size]) <
        0.001,
    )
  }
  await dragMark(['Space'], 320, 270, 45, 20)
  const moved = await art.boundingBox()
  assert(Math.abs(moved.x - enlarged.x - 45) < 1)
  await dragMark(['Alt'], 300, 230, 60, 55)
  const line = drawing.locator('[data-mark="4"] line').first()
  assert(
    Math.abs(Number(await line.getAttribute('x1')) - ((bounds.x + 300 - moved.x) / moved.width) * 1280) <
      1,
  )
  await page.keyboard.press('Control+z')
  await drawing.click({ button: 'right', position: { x: 390, y: 155 } })
  await click('Text einfügen')
  await page.locator('#markText').waitFor()
  await page.keyboard.type('Test')
  await page.keyboard.press('Enter')
  const newLabel = drawing.locator('[data-mark="4"] text')
  const pos = await newLabel.evaluate((el) => {
    const point = new DOMPoint(
      Number(el.getAttribute('x')),
      Number(el.getAttribute('y')),
    ).matrixTransform(el.getScreenCTM())
    return { x: point.x, y: point.y }
  })
  assert(Math.abs(pos.y - bounds.y - 155) < 2)
  assert(Math.abs(pos.x - bounds.x - 390) < 2)
  await page.keyboard.press('Delete')
  await page.keyboard.press('0')
  await page.waitForFunction(
    () =>
      document.querySelector('.artwork').getBoundingClientRect().width <=
      document.querySelector('.drawing').clientWidth + 1,
  )
  await dragMark(['Control', 'Shift'], 50, 50)
  await dragMark(['Control'], 190, 190)
  assert.equal(await drawing.locator('[data-mark="3"]').getAttribute('stroke'), '#168463')
  assert.equal(await drawing.locator('rect').count(), 2)
  await shot('editor')
  await click('Fertig')
  await saved()
  const inserted = (await read()).scenes[1]
  assert.deepEqual(
    inserted.marks.map((m) => m.type),
    ['text', 'pen', 'note', 'start', 'zoom'],
  )
  assert.equal(inserted.camera, 'Kamerafahrt')
  assert.equal(inserted.marks[0].text, 'Nebel')
  console.log('Kontextmenü, Bilder und Vektoren OK')
  await page.locator('[data-column="direction"]').click({ button: 'right' })
  await click('Regie ausblenden')
  await page.locator('.headings [data-column="direction"]').waitFor({ state: 'detached' })
  await saved()
  assert(!(await read()).columns.includes('direction'))
  await page.locator('.headings .art-head').click({ button: 'right' })
  const menu = page.locator('.columns-menu')
  await menu.getByRole('checkbox', { name: 'Lyrics' }).click()
  await menu.getByRole('checkbox', { name: 'Musikspur' }).click()
  await page.keyboard.press('Escape')
  await saved()
  assert((await read()).columns.includes('track'))
  await page.reload()
  await saved()
  assert.equal(await scene.locator('.lyrics').count(), 1)
  assert.equal(await scene.locator('.track').count(), 1)
  assert.equal(await scene.locator('.direction').count(), 0)
  await page.locator('.topbar .status').click({ button: 'right' })
  await menu.getByText('Zurücksetzen').click()
  assert.equal(await scene.locator('.track, .lyrics').count(), 0)
  await menu.getByText('Alle anzeigen').click()
  await page.locator('.stamp').click()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await scene.locator('.effects textarea').fill('Lichtblitz')
  await page.locator('.stamp').click()
  await saved()
  assert.equal((await read()).scenes[0].effects, 'Lichtblitz')
  const marks = page.locator('.timestamp input')
  const setTime = async (i, text) => {
    await marks.nth(i).fill(text)
    await marks.nth(i).press('Enter')
    await saved()
  }
  await setTime(0, '0,25')
  await setTime(1, '00:03.48')
  assert.equal((await read()).scenes[0].duration, 3.23)
  assert.equal(await marks.nth(2).inputValue(), '6,48')
  await setTime(1, '0,12')
  assert.equal(await marks.nth(1).inputValue(), '3,48')
  console.log('Zeitmarken mit Vorlauf und Hundertsteln OK')
  await page.locator('.preview').click()
  await page.locator('.player').waitFor()
  await page.waitForTimeout(300)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  const film = page.locator('.film-art').first()
  const state = await film.getAttribute('style')
  await page.waitForTimeout(350)
  assert.notEqual(await film.getAttribute('style'), state)
  assert.equal(await film.locator('polyline').count(), 1)
  assert.equal(await film.locator('rect').count(), 0)
  await shot('player')
  await page.keyboard.press('Escape')
  console.log('Spalten und Vorschau OK')
  for (const [label, ext] of [
    ['Storyboard als PDF', 'pdf'],
    ['Projekt exportieren', 'json'],
  ]) {
    await page.locator('.brand').click()
    const dl = page.waitForEvent('download')
    await click(label)
    const result = await dl
    assert.match(result.suggestedFilename(), new RegExp(ext + '$'))
    if (process.env.SHOTS) await result.saveAs(path.join(process.env.SHOTS, 'board.' + ext))
  }
  await page.locator('input[accept=".json"]').setInputFiles({
    name: 'import.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        board: {
          title: 'Blendentest',
          offset: 0,
          scenes: [
            { ...inserted, marks: [], image: '', duration: 1, transition: 'Überblendung' },
            { ...inserted, id: 'other', marks: [], image: '', duration: 1, transition: 'Schwarzblende' },
          ],
        },
        assets: {},
      }),
    ),
  })
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await saved()
  await page.locator('.preview').click()
  await page.waitForFunction(() => {
    const f = document.querySelectorAll('.film')
    return f.length === 2 && Number(f[1].style.opacity) > 0.12 && Number(f[1].style.opacity) < 1
  })
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('.film')).some(
      (f) => f.style.background === 'black' && f.style.opacity === '1',
    ),
  )
  console.log('Import, Überblendung und Schwarzblende OK')
  assert.deepEqual(errors, [])
  console.log('Export OK')
} catch (err) {
  await shot('failed')
  throw err
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
