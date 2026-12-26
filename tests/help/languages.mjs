import { startBrowser } from '../support/browser.mjs'
import assert from 'node:assert/strict'
import { mkdtemp, cp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-languages-'))
await cp('storyboard/images', path.join(dir, 'images'), { recursive: true })
const source = JSON.parse(await readFile('storyboard/board.json', 'utf8'))
delete source.track
source.columns = ['action', 'direction', 'sound']
source.scenes = source.scenes.slice(0, 3)
source.scenes[0].transition = 'Überblendung'
source.scenes[0].title = '朝の駅 · Le matin'
source.scenes[0].shot = 'Totale'
source.offset = 0.25
const original = JSON.stringify(source)
const boardFile = path.join(dir, 'board.json')
await writeFile(boardFile, original)
process.env.FRAMEBOARD_DIR = dir
const { browser, server } = await startBrowser({ port: 5393 })
const page = await browser.newPage({ locale: 'fr-CA', viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(7500)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e)
})
page.on('console', (m) => {
  if (/intlify|jsPDF/i.test(m.text())) errors.push(m.text())
})
/**
 * Save the active localized view.
 * @param name - Screenshot stem.
 * @returns A promise that resolves on completion.
 */
const screenshot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.status').filter({ hasText: 'Enregistré' }).waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'fr')
  for (const [code, label, preview, direction, transition, shot, offset] of [
    ['en', 'English', 'Preview', 'Direction', 'Dissolve', 'Wide shot', '0.25'],
    ['fr', 'Français', 'Aperçu', 'Réalisation', 'Fondu enchaîné', 'Plan d’ensemble', '0,25'],
    ['ja', '日本語', 'プレビュー', '演出', 'ディゾルブ', 'ロング', '0.25'],
    ['de', 'Deutsch', 'Vorschau', 'Regie', 'Überblendung', 'Totale', '0,25'],
  ]) {
    await page.locator('.brand').click()
    await page.locator('.language-menu').click()
    await page.getByText(label, { exact: true }).click()
    await page.locator('html[lang="' + code + '"]').waitFor()
    await page.locator('.preview').filter({ hasText: preview }).waitFor()
    assert.equal(
      (await page.locator('[data-column=direction]').innerText()).toLowerCase(),
      direction.toLowerCase(),
    )
    assert.equal((await page.locator('.transition').first().textContent()).trim(), transition)
    assert.equal((await page.locator('.shot').first().textContent()).trim(), shot)
    assert.equal(await page.locator('.timestamp input').first().inputValue(), offset)
    assert.equal(await page.locator('.scene-title').first().inputValue(), source.scenes[0].title)
    await page.reload()
    await page.locator('.preview').filter({ hasText: preview }).waitFor()
    await page.locator('[data-column=direction]').click({ button: 'right' })
    await page.locator('.columns-menu').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await screenshot('board-' + code)
    await page.keyboard.press('Escape')
    if (code === 'ja') {
      await page.locator('.brand').click()
      const dl = page.waitForEvent('download')
      await page.getByText('絵コンテをPDFで出力').click()
      const result = await dl
      const pdf = await readFile(await result.path())
      assert(pdf.includes(Buffer.from('/FontFile2')))
      if (process.env.SHOTS) await result.saveAs(path.join(process.env.SHOTS, 'board-ja.pdf'))
    }
    console.log(label, 'OK')
  }
  assert.equal(await readFile(boardFile, 'utf8'), original)
  assert.deepEqual(errors, [])
} catch (e) {
  await screenshot('languages-failed')
  throw e
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
