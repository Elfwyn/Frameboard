import assert from 'node:assert/strict'

/**
 * Test visible silhouette selection and obscured figures.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkPicking(fixture) {
  const { page, q, key, turn, click, levels, row, save, read, knob } = fixture

  // Pick by visible silhouette without opening the layer panel or switching tools.
  assert.equal(await page.locator('.layers-open').count(), 0)
  const canvas = await q('.drawing').boundingBox()
  /**
   * Map drawing coordinates to screen coordinates.
   * @param x - Horizontal position.
   * @param y - Vertical position.
   * @returns The projected location.
   */
  const point = (x, y) =>
    page.mouse.move(canvas.x + (x * canvas.width) / 1280, canvas.y + (y * canvas.height) / 720, {
      steps: 5,
    })
  /**
   * Check which layer receives a click.
   * @param x - Horizontal position.
   * @param y - Vertical position.
   * @param id - Expected mark identifier.
   * @returns A promise that resolves on completion.
   */
  const picked = async (x, y, id) => {
    await point(x, y)
    await page.mouse.down()
    await q('.drawing .selected-mark[data-mark="' + id + '"]').waitFor()
  }
  await picked(426, 330, 1) // Mio, first press starts a drag
  const origin = await q('.motif-box').boundingBox()
  await point(326, 330)
  await page.mouse.up()
  assert.ok(
    Math.abs((await q('.motif-box').boundingBox()).x - origin.x + (100 * canvas.width) / 1280) < 2,
  )
  await key('Control+z')
  await picked(830, 260, 0) // Lea
  await page.mouse.up()
  await picked(740, 330, 2) // Emil covers Lea, even with Lea selected
  await page.mouse.up()
  await picked(755, 145, 0) // Lea through an empty part of Emil's bounding box
  await page.mouse.up()
  assert.equal(await page.locator('.drawing [data-kind=pen]').count(), 0)
  const angle = await turn(23.4)
  assert.ok(Math.abs(angle - 23.4) < 0.4, 'free angle ' + angle)
  /**
   * Read the active motif transform.
   * @returns A promise for the transform.
   */
  const artworkTransform = () =>
    q('.drawing g[data-pick="0"]').evaluate((el) =>
      el.parentElement.parentElement.getAttribute('transform'),
    )
  const rotated = await artworkTransform()
  assert.ok(rotated.includes('rotate(' + angle + ')'))
  await key('Control+z')
  assert.doesNotMatch(await artworkTransform(), /rotate\(/)
  await key('Control+y')
  assert.equal(await artworkTransform(), rotated)
  await key('Control+z')
  await key('p')
  await point(830, 260)
  await page.mouse.down()
  await point(830, 320)
  await page.mouse.up()
  assert.equal(await page.locator('.drawing [data-kind=pen]').count(), 1)
  await click('.cancel-edit')
  await click('.frame')
  await click('.layers-tab')
  await q('.scene-level .grip').dragTo(levels.first())
  await q('.drawing [data-artwork=base]').waitFor()
  assert.ok(await levels.first().evaluate((el) => el.classList.contains('scene-level')))
  // Once the opaque scene is above the cutouts, they cannot intercept a click.
  const visible = await q('.drawing').boundingBox()
  await page.mouse.click(visible.x + visible.width / 2, visible.y + visible.height / 2)
  assert.equal(await page.locator('.drawing .motif-box').count(), 0)
  await key('Control+z')
  await row('Mio').locator('.grip').dragTo(levels.last())
  assert.match(await levels.last().innerText(), /Mio/)
  await save()
  const saved = await read()
  assert.deepEqual(
    saved.marks.map((m) => m.type),
    ['mask', 'mask', 'mask'],
  )
  const m = saved.marks.find((m) => m.layer.image === 'person-9.png')
  assert.ok(m.layer.placement.scale < 1)
  assert.equal(saved.layerOrder.at(-1), m.layer.orderId)
  await page.reload()
  await click('.frame')
  await click('.layers-tab')
  assert.match(await levels.last().innerText(), /Mio/)
  await row('Mio').locator('.grip').dragTo(levels.first())
  await row('Mio').locator('.eye').click()
  assert.equal(await page.locator(knob).count(), 0)
  await row('Mio').locator('.eye').click()
  await q(knob).waitFor()
  await row('Mio').locator('.lock').click()
  assert.ok(await row('Mio').locator('.grip').isDisabled())
  assert.equal(await page.locator(knob).count(), 0)
  await click('.cancel-edit')
  await q('.editor').waitFor({ state: 'detached' })
  assert.deepEqual(await read(), saved)
}
