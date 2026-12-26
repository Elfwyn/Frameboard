import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * Verify layer composition, styling and preview rendering.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkComposition(fixture) {
  const { find, read, drag, shot, page, right, drawing, click, saved, tool, view, cards, errors } =
    fixture

  await find('.montage-menu').click()
  await find('.layer-row').last().click()
  const form = find('.layer-fields')
  const image = (await read()).gallery[1].image
  await form.locator('.layer-source').selectOption('image:' + image)
  await form.locator('[data-cue=from]').fill('0.4')
  await form.locator('[data-cue=from]').blur()
  await form.locator('.layer-entry').selectOption('fadeIn')
  await form.getByText('Bewegungspfeil zeichnen').click()
  await find('.montage-menu').waitFor({ state: 'detached' })
  await drag([
    [0.13, 0.77],
    [0.33, 0.57],
  ])
  await shot('montage')
  await page.keyboard.press('r')
  await find('.player [data-layer=split]').waitFor()
  await find('.player [data-layer=pip]').waitFor()
  await shot('montage-preview')
  await page.keyboard.press('Escape')
  await find('.player').waitFor({ state: 'detached' })
  await find('.drawing').waitFor()
  await right(drawing)
  await click('Übergang')
  await find('.cue-fields input[type=number]').fill('1.2')
  await find('.cue-fields input[type=number]').blur()
  await click('Irisblende')
  await click('Fertig')
  await saved()
  const first = (await read()).scenes[0]
  assert.equal(first.cameraCue.magnification, 1.5)
  assert.equal(first.cameraCue.from, 0.2 / 3)
  assert.equal(first.cameraCue.curve, 'linear')
  assert.equal(first.transition, 'Irisblende')
  assert.equal(first.transitionDuration, 1.2)
  assert.equal(first.marks.at(-1).layer.image, image)
  assert.equal(first.marks.at(-1).layer.from, 0.4 / 3)
  assert(first.marks.at(-1).layer.travel)
  await find('.preview').click()
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.film')].some((el) => el.style.clipPath.startsWith('circle(')),
  )
  await page.keyboard.press('Escape')
  console.log('Splitscreen, Bild im Bild, Zeitfenster, Ebenenbewegung und Irisblende OK')
  await find('.scene .frame').nth(1).click()
  await tool('mask', [
    [0.34, 0.08],
    [0.57, 0.14],
    [0.75, 0.39],
    [0.62, 0.86],
    [0.3, 0.97],
    [0.12, 0.52],
    [0.33, 0.08],
  ])
  await shot('mask-edit')
  await click('Fertig')
  await saved()
  await right(find('.scene .frame').nth(1))
  await click('In Galerie übernehmen')
  await page.waitForFunction(() =>
    document.querySelector('.q-notifications').innerText.includes('Konzeptgalerie'),
  )
  await saved()
  assert.equal((await read()).gallery.length, 5)
  await find('.brand').click()
  const dl = page.waitForEvent('download')
  await click('Projekt exportieren')
  const result = await dl
  const pack = JSON.parse(await readFile(await result.path(), 'utf8'))
  assert(pack.assets[image])
  await find('input[accept=".json"]').setInputFiles(await result.path())
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.scene [data-layer=pip] image') !== null)
  await saved()
  const after = await read()
  assert.notEqual(after.gallery[1].image, image)
  assert.equal(after.gallery[1].image, after.scenes[0].marks.at(-1).layer.image)
  await view()
  await shot('gallery-restored')
  assert.equal(await cards.count(), 5)
  assert.deepEqual(errors, [])
  console.log('Freistellung, Galerie-Schnappschuss und Projekttransfer OK')
}
