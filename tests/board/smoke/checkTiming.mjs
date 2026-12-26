import assert from 'node:assert/strict'
import path from 'node:path'

/**
 * Check timing, column selection, transitions and export.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkTiming(fixture) {
  const { marks, saved, read, page, shot, click, inserted, errors } = fixture

  /**
   * Edit the start time of a scene.
   * @param i - Zero-based scene index.
   * @param text - User input.
   * @returns A promise that resolves on completion.
   */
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
}
