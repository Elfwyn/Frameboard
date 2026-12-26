import assert from 'node:assert/strict'

/**
 * Verify conflicts during drawing and subsequent resynchronization.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to a synchronization helper and the shared layer ID.
 */
export async function checkConcurrentEdits(fixture) {
  const { page, r, desktop, q, compare, first, pens, both } = fixture

  // A concurrent desktop edit must not overwrite an ongoing pointer gesture.
  await page.mouse.move(r.x + 80, r.y + 320)
  await page.mouse.down()
  await page.mouse.move(r.x + 200, r.y + 345, { steps: 5 })
  await desktop('undo')
  await q('.sync-dialog').waitFor()
  await page.mouse.up()
  await q('.sync-dialog .bg-teal-9').tap()
  await q('.sync-dialog').waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await desktop('redo')
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  const exact = await page.evaluate(() => [
    window.submitted.scene.marks,
    window.received.draft.scene.marks,
  ])
  assert.deepEqual(...exact)
  assert.equal(await page.evaluate(() => window.received.draft.scene.action), '')
  await page.evaluate(() => window.socket.close())
  await q('.sync-dialog').waitFor()
  await desktop('undo')
  await q('.sync-dialog').waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await desktop('redo')
  await pens.nth(1).waitFor()
  await page.reload()
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  console.log('Concurrent edit and reconnect OK')
  /**
   * Wait for the browser to show the synchronized project.
   * @returns A promise for the connected state.
   */
  const sync = () => q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  const pip = q('.drawing [data-kind=pip]')
  await q('[data-tab=montage]').tap()
  await q('.ribbon-command').filter({ hasText: 'picture_in_picture_alt' }).tap()
  await page.mouse.move(r.x + 390, r.y + 210)
  await page.mouse.down()
  await page.mouse.move(r.x + 590, r.y + 360, { steps: 10 })
  await page.mouse.up()
  await pip.waitFor()
  await sync()
  const layer = await pip.getAttribute('data-object')
  assert.equal((await desktop('read')).layer, layer)
  await q('.inline-look .image-rotation').fill('26')
  await sync()
  await q('.ribbon-command').filter({ hasText: 'settings' }).tap()
  await q('.layer-through').selectOption({ index: 1 })
  await sync()
  await page.mouse.click(15, 130)
  await q('.layer-through').waitFor({ state: 'detached' })
  await q('.ribbon-command').filter({ hasText: 'delete_outline' }).tap()
  await sync()
  assert.equal((await desktop('read')).layer, undefined)
  await desktop('undo')
  await pip.waitFor()
  assert.equal(await pip.getAttribute('data-object'), layer)
  console.log('Layer creation, change, delete and desktop undo OK')
  await q('.editor input[type=file]').first().setInputFiles('src-tauri/icons/icon.png')
  await q('.gallery-strip button').nth(4).waitFor({ state: 'attached' })
  await q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  assert.equal((await desktop('read')).gallery, 5)
  return { sync, layer }
}
