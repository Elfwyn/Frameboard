import assert from 'node:assert/strict'

/**
 * Check independent stacking in a later scene.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkZOrder(fixture) {
  const { q, levels, scene, page, closeEditor, read, extended, openLayers, menu, bars } = fixture

  // The shared source belongs to the first shot. Sorting it in a later
  // shot changes only this shot's compositing order, never ownership or timing.
  /**
   * Inspect scene stacking order.
   * @param root - Root locator.
   * @returns A promise for the rendered layer order.
   */
  const stack = (root) =>
    root.locator('[data-artwork]').evaluateAll((els) => els.map((el) => el.dataset.artwork))
  assert.deepEqual(await stack(q('.drawing')), ['backdrop', 'inset'])
  await q('.inherited .grip').dragTo(q('.scene-level'))
  assert.match(await levels.first().innerText(), /Scene 0/)
  assert.deepEqual(await stack(q('.drawing')), ['inset', 'backdrop'])
  assert.deepEqual(await stack(scene(1)), ['backdrop', 'inset'])
  await page.keyboard.press('Control+z')
  assert.deepEqual(await stack(q('.drawing')), ['backdrop', 'inset'])
  await q('.scene-level .grip').dragTo(q('.inherited'))
  assert.deepEqual(await stack(q('.drawing')), ['inset', 'backdrop'])
  await closeEditor(true)
  assert.deepEqual(await stack(scene(1)), ['inset', 'backdrop'])
  assert.deepEqual(await stack(scene(0)), ['backdrop'])
  assert.equal((await read()).scenes[1].marks.length, 0)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
  await q('.inherited .eye').click()
  assert.equal(await q('.drawing [data-layer]').count(), 0)
  assert.equal(await q('.scene [data-layer]').count(), 2)
  await q('.step-back').click()
  assert.equal(await q('.drawing [data-layer]').count(), 1)
  await q('.step-forward').click()
  assert.equal(await q('.drawing [data-layer]').count(), 0)
  await closeEditor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
  await q('.inherited .mini').click()
  await q('.shared-properties .image-opacity').fill('64')
  await page.keyboard.press('Escape')
  await q('.shared-properties').waitFor({ state: 'detached' })
  await q('.scene-level').click()
  await q('.image-opacity').fill('55')
  await page.keyboard.press('Escape')
  await q('.image-controls').waitFor({ state: 'detached' })
  assert.deepEqual(await read(), extended)
  await page.keyboard.press('r')
  await q('.player [data-layer] [opacity="0.64"]').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await closeEditor(true)
  const adjusted = await read()
  assert.equal(adjusted.scenes[0].marks[0].layer.opacity, 0.64)
  assert.equal(adjusted.scenes[1].look.opacity, 0.55)
  assert.equal(adjusted.scenes[1].marks.length, 0)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await page.keyboard.press('Control+z')
  await q('.asset-strips').first().waitFor({ state: 'detached' })
  await menu(1, '.extend-prev')
  assert.equal(await bars.count(), 2)
  await menu(1, '.extend-next')
  assert.equal(await bars.count(), 3)
}
