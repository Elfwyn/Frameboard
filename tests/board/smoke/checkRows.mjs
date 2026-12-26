import assert from 'node:assert/strict'

/**
 * Verify row insertion, scene edits and drawing persistence.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to the inserted scene and saved marks.
 */
export async function checkRows(fixture) {
  const { dragMark, drawing, shot, click, saved, read, page, scene } = fixture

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
  return { inserted, marks }
}
