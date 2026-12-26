import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

/**
 * Test projection edits across scene boundaries.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkInheritance(fixture) {
  const { file, page, q, click, key, row, turn, save, errors, shot } = fixture

  // A cutout carried into a later scene still has just one editable original.
  const more = JSON.parse(await readFile(file, 'utf8'))
  const lea = more.scenes[0].marks.find((m) => m.layer.image === 'person-7.png')
  const later = { ...more.scenes[0], id: 'later', marks: [], layerOrder: undefined }
  more.scenes.push(later)
  lea.layer.through = later.id
  await writeFile(file, JSON.stringify(more))
  await page.reload()
  await page.locator('.scene').last().locator('.frame').click()
  const second = await q('.drawing').boundingBox()
  /**
   * Drag a shared figure horizontally.
   * @param dx - Horizontal displacement.
   * @returns The drag promise.
   */
  const moveShared = (dx) =>
    page.mouse.move(
      second.x + ((830 + dx) * second.width) / 1280,
      second.y + (260 * second.height) / 720,
      { steps: 5 },
    )
  // Reorder only the projection on this row via the visible inherited figure.
  await moveShared(0)
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await click('.editor-menu [data-order=sendToBack]')
  await q('.drawing [data-artwork=base]').waitFor()
  await q('.editor-menu').waitFor({ state: 'detached' })
  await key('Control+z')
  await q('.drawing [data-artwork=base]').waitFor({ state: 'detached' })
  await moveShared(0)
  await page.mouse.down()
  await moveShared(-100)
  await page.mouse.up()
  await q('.motif-box').waitFor()
  await click('.layers-tab')
  assert.match(await q('.inherited.current').innerText(), /Lea/)
  await key('Control+z')
  await key('Control+y')
  await row('Lea').locator('.name button').click()
  await q('.motif-box').waitFor()
  assert.equal(await turn(-26, true), -30)
  await key('Control+F1')
  await q('.inline-look .degrees').waitFor()
  assert.equal(await turn(-165, true), 165)
  await key('Control+z')
  assert.equal(await q('.inline-look .degrees').inputValue(), '-30')
  await key('Control+y')
  const opacity = q('.inline-look .image-opacity')
  assert.equal(await q('.inline-look .degrees').inputValue(), '165')
  const percent = q('.inline-look .scale-percent')
  const initial = Number(await percent.inputValue())
  await q('.drawing').hover()
  await page.keyboard.down('Alt')
  await page.mouse.wheel(0, 100)
  await page.keyboard.up('Alt')
  await page.waitForFunction(
    (before) => document.querySelector('.inline-look .scale-percent').valueAsNumber < before,
    initial,
  )
  await key('Control+z')
  assert.equal(Number(await percent.inputValue()), initial)
  await percent.fill('70')
  await percent.press('Enter')
  await opacity.press('ArrowLeft')
  assert.equal(await opacity.inputValue(), '99')
  await key('Control+z')
  assert.equal(await opacity.inputValue(), '100')
  await key('Control+y')
  assert.equal(await opacity.inputValue(), '99')
  await save()
  const updated = JSON.parse(await readFile(file, 'utf8'))
  const moved = updated.scenes[0].marks.find((m) => m.layer.image === 'person-7.png')
  /**
   * Measure the center of a saved mark.
   * @param mark - Drawing mark.
   * @returns Its horizontal center.
   */
  const centerX = (mark) => {
    const xs = mark.points.map(([x]) => x)
    return (Math.min(...xs) + Math.max(...xs)) / 2
  }
  assert.ok(Math.abs(centerX(moved) - centerX(lea) + 100) < 2)
  assert.equal(moved.layer.placement.scale, 0.7)
  assert.equal(moved.layer.through, later.id)
  assert.equal(moved.layer.rotation, 165)
  assert.equal(moved.layer.opacity, 0.99)
  assert.deepEqual(updated.scenes.at(-1).marks, [])
  assert.deepEqual(errors, [])
  console.log(
    'Direct picking, rotating, snapping, undo, shared cutouts, dragging, pen override, overlapping cutouts, quick extraction, scale, contour, layer depth, reload and cancel OK',
  )
}
