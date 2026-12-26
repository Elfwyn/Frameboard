import assert from 'node:assert/strict'

/**
 * Exercise strip resizing, splitting and source timing.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkResize(fixture) {
  const { scene, page, q, bars, read, menu, apply, errors } = fixture

  /**
   * Drag an image strip between rows.
   * @param from - Starting row.
   * @param to - Destination row.
   * @returns A promise that resolves on completion.
   */
  const dragBar = async (from, to) => {
    const a = await scene(from).locator('.asset-bar[data-slot="1"]').boundingBox()
    const b = await scene(to).boundingBox()
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await page.mouse.move(a.x + a.width / 2, b.y + b.height / 2, { steps: 10 })
    await page.mouse.up()
    await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
    assert.equal(await q('.asset-dialog').count(), 0)
  }
  await dragBar(2, 3)
  assert.equal(await bars.count(), 4)
  assert.equal((await read()).scenes[0].marks[0].layer.source, 's1')
  await dragBar(0, 1)
  assert.equal(await bars.count(), 3)
  await dragBar(1, 0)
  assert.equal(await bars.count(), 4)
  await dragBar(0, 1)
  await dragBar(3, 1)
  assert.equal(await q('.asset-strips').count(), 0)
  assert.equal((await read()).scenes.flatMap((s) => s.marks).length, 0)
  await menu(0, '.edit-strip')
  await q('.image-opacity').fill('65')
  await q('.image-rotation').fill('-32.5')
  await q('.mirrorX').click()
  await q('.asset-end').selectOption({ index: 2 })
  await q('.asset-behind').click()
  await q('.asset-dialog .step-back').click()
  await q('.asset-dialog .step-forward').click()
  await q('.corners button').nth(2).click()
  assert.equal(await q('.asset-samples [data-layer=pip]').count(), 3)
  await apply()
  assert.equal(await bars.count(), 3)
  assert.equal(await q('.scene [data-layer=pip]').count(), 3)
  assert.equal(await q('.asset-bar.first[data-slot="1"]').count(), 1)
  assert.equal(await q('.asset-bar.final[data-slot="1"]').count(), 1)
  const b = await read()
  assert.deepEqual(
    b.scenes.map((s) => s.marks.length),
    [1, 0, 0, 0],
  )
  assert.equal(b.scenes[0].marks[0].layer.through, b.scenes[2].id)
  assert.equal(b.scenes[0].marks[0].layer.behind, true)
  assert.equal(b.scenes[0].marks[0].layer.rotation, -32.5)
  assert.equal(b.scenes[0].marks[0].layer.opacity, 0.65)
  assert.equal(b.scenes[0].marks[0].layer.mirrorX, true)
  await q('.rail-tile').nth(1).hover()
  await q('.rail-peek [data-layer=pip]').waitFor()
  await page.reload()
  await bars.nth(1).click()
  {
    await q('.asset-end').selectOption({ index: 3 })
    await q('.asset-behind').click()
    await apply()
    assert.equal(await bars.count(), 4)
    assert.equal(await q('.scene [data-layer=pip] [transform*="rotate(-32.5)"]').count(), 4)
    assert.equal((await read()).scenes[0].marks[0].layer.behind, false)
    await page.keyboard.press('Control+z')
    await page.waitForFunction(() => document.querySelectorAll('.asset-bar[data-slot="1"]').length === 3)
    await q('.frame').nth(1).click()
    await q('.drawing [data-layer=pip]').waitFor()
    await page.keyboard.press('r')
    await q('.player [data-layer=pip]').waitFor()
    const result = await page.evaluate(async () => {
      const { splitScenes } = await import('/src/project/timeline/rhythm.ts')
      const { videoTracks } = await import('/src/project/timeline/cutPlan.ts')
      const { compose } = await import('/src/project/timeline/spans.ts')
      const { layerState } = await import('/src/project/layers/animation.ts')
      const { call } = await import('/src/project/storage/files.ts')
      const board = JSON.parse(await call('read_board'))
      board.scenes[0].marks[0].layer.travel = [
        [0, 0],
        [100, 0],
      ]
      const local = structuredClone(board)
      delete local.scenes[0].marks[0].layer.through
      const [first, second] = splitScenes(local, [0.5])
      if (first.marks[0].layer.through !== second.id || second.marks.length)
        throw Error('Local PiP duplicated')
      const scenes = splitScenes(board, [0.5, 4])
      const tracks = videoTracks({ ...board, scenes })
      const { frames } = compose(scenes)
      return [
        scenes.flatMap((s) => s.marks).length,
        tracks.map((t) => t[1]?.source.offsetUs || 0),
        layerState(frames[1].marks[0], 1).local,
        layerState(frames[2].marks[0], 0).local,
      ]
    })
    assert.equal(result[0], 1)
    assert.deepEqual(result[1], [0, 500000, 1000000, 3000000, 4000000, 0])
    assert.equal(result[2], result[3])
  }
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await q('.drawing').waitFor({ state: 'detached' })
  await bars.last().click()
  await q('.asset-remove').click()
  await q('.asset-dialog').waitFor({ state: 'detached' })
  assert.equal(await bars.count(), 0)
  assert.deepEqual(errors, [])
  console.log('Image spans, shared source and composed preview OK')
}
