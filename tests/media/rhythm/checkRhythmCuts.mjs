import assert from 'node:assert/strict'

/**
 * Verify marker editing, cut alignment and scene generation.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkRhythmCuts(fixture) {
  const { saved, page, x, y, confirm, help, dialog, markers, errors } = fixture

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
}
