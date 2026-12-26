import assert from 'node:assert/strict'

/**
 * Exercise imported artwork, text and drawing tools.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to drawing locator and gesture helper.
 */
export async function checkArtwork(fixture) {
  const { page, shot, click } = fixture

  await page.locator('.editor input[type=file]').first().setInputFiles('src-tauri/icons/icon.png')
  await page.locator('.drawing img').waitFor()
  const drawing = page.locator('.drawing')
  await shot('editor-clean')
  await drawing.click({ button: 'right', position: { x: 120, y: 85 } })
  await click('Text einfügen')
  await page.locator('#markText').waitFor()
  await page.keyboard.type('Nebel')
  await page.keyboard.press('Enter')
  const bounds = await drawing.boundingBox()
  /**
   * Draw a mark using a modified pointer gesture.
   * @param keys - Modifier keys.
   * @param x - Start x.
   * @param y - Start y.
   * @param dx - Horizontal distance.
   * @param dy - Vertical distance.
   * @param button - Mouse button.
   * @returns A promise that resolves on completion.
   */
  async function dragMark(keys, x, y, dx = 280, dy = 140, button = 'left') {
    for (const key of keys) await page.keyboard.down(key)
    await page.mouse.move(bounds.x + x, bounds.y + y)
    await page.mouse.down({ button })
    await page.mouse.move(bounds.x + x + dx, bounds.y + y + dy, { steps: 10 })
    await page.mouse.up({ button })
    for (const key of [...keys].reverse()) await page.keyboard.up(key)
  }
  await dragMark([], 40, 40)
  await drawing.click({ button: 'right', position: { x: 420, y: 170 } })
  await click('Auswählen')
  await drawing.locator('g[data-mark="1"] polyline[vector-effect]').waitFor()
  await dragMark([], 600, 80, 120, 45)
  assert.equal(await drawing.locator('[data-mark]').count(), 2)
  // Click slightly off the centre of the thin pen line.
  await drawing.click({ position: { x: 180, y: 116 } })
  assert.equal(await drawing.locator('.selected-mark').getAttribute('data-mark'), '1')
  await page.keyboard.press('Delete')
  assert.equal(await drawing.locator('[data-mark]').count(), 1)
  assert.equal(await drawing.locator('text').textContent(), 'Nebel')
  await page.keyboard.press('Control+z')
  assert.equal(await drawing.locator('[data-mark]').count(), 2)
  await page.keyboard.press('v')
  assert.equal(await drawing.locator('.selected-mark').count(), 0)
  assert.equal(await drawing.locator('polyline').count(), 1)
  console.log('Auswahl ohne Zeichnen, Entf und Rückgängig OK')
  await dragMark(['Shift'], 80, 220)
  assert.equal(await drawing.locator('[data-mark="2"]').getAttribute('stroke'), '#e53e36')
  await dragMark(['Alt'], 250, 320)
  assert.equal(await drawing.locator('[data-mark="3"]').getAttribute('stroke'), '#215cc5')
  const art = page.locator('.artwork')
  const anchor = [bounds.x + 215, bounds.y + 202]
  await page.mouse.move(...anchor)
  await page.mouse.wheel(0, -340)
  await page.waitForFunction(
    () =>
      document.querySelector('.artwork').getBoundingClientRect().width >
      document.querySelector('.drawing').clientWidth * 1.5,
  )
  const enlarged = await art.boundingBox()
  for (const [k, d, size] of [
    [0, 'x', 'width'],
    [1, 'y', 'height'],
  ]) {
    assert(
      Math.abs((anchor[k] - bounds[d]) / bounds[size] - (anchor[k] - enlarged[d]) / enlarged[size]) <
        0.001,
    )
  }
  await dragMark(['Space'], 320, 270, 45, 20)
  const moved = await art.boundingBox()
  assert(Math.abs(moved.x - enlarged.x - 45) < 1)
  await dragMark(['Alt'], 300, 230, 60, 55)
  const line = drawing.locator('[data-mark="4"] line').first()
  assert(
    Math.abs(Number(await line.getAttribute('x1')) - ((bounds.x + 300 - moved.x) / moved.width) * 1280) <
      1,
  )
  await page.keyboard.press('Control+z')
  await drawing.click({ button: 'right', position: { x: 390, y: 155 } })
  await click('Text einfügen')
  await page.locator('#markText').waitFor()
  await page.keyboard.type('Test')
  await page.keyboard.press('Enter')
  const newLabel = drawing.locator('[data-mark="4"] text')
  const pos = await newLabel.evaluate((el) => {
    const point = new DOMPoint(
      Number(el.getAttribute('x')),
      Number(el.getAttribute('y')),
    ).matrixTransform(el.getScreenCTM())
    return { x: point.x, y: point.y }
  })
  assert(Math.abs(pos.y - bounds.y - 155) < 2)
  assert(Math.abs(pos.x - bounds.x - 390) < 2)
  await page.keyboard.press('Delete')
  await page.keyboard.press('0')
  await page.waitForFunction(
    () =>
      document.querySelector('.artwork').getBoundingClientRect().width <=
      document.querySelector('.drawing').clientWidth + 1,
  )
  await dragMark(['Control', 'Shift'], 50, 50)
  return { drawing, dragMark }
}
