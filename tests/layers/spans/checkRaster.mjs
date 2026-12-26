import assert from 'node:assert/strict'

/**
 * Verify opacity and rotation on the exported canvas.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkRaster(fixture) {
  const { scene, q, openLayers, levels, closeEditor, page, read, extended } = fixture

  // Render the actual SVG as in PDF export. White at 42% on black should be
  // grey, including the rotated corner beyond the original 818..1242 × 440..680 box.
  for (const svg of [scene(1).locator('.frame svg').first(), q('#rail-1 svg').first()]) {
    const [center, outside, corner] = await svg.evaluate(async (el) => {
      const copy = el.cloneNode(true)
      // Colour just the backdrop in this copy. The video timing fixture uses
      // the same source file for every scene.
      copy
        .querySelector('image')
        .setAttribute(
          'href',
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAJAQAAAAATUZGfAAAAC0lEQVQI12NgwAkAABsAAVJE5KkAAAAASUVORK5CYII=',
        )
      copy.setAttribute('width', '1280')
      copy.setAttribute('height', '720')
      const img = new Image()
      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(copy))
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      return [
        [1030, 560],
        [830, 450],
        [1160, 695],
      ].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[0])
    })
    assert.ok(Math.abs(center - 107) <= 2, 'blended centre ' + center)
    assert.equal(outside, 0)
    assert.ok(Math.abs(corner - 107) <= 2, 'rotated corner ' + corner)
  }
  await openLayers(0)
  assert.equal(await levels.count(), 1) // The original image is its own backdrop.
  await closeEditor()
  await openLayers(1)
  assert.equal(await levels.count(), 2)
  assert.match(await q('.layer-panel header').innerText(), /Ebenen · 2/)
  assert.match(await levels.first().innerText(), /Scene 1/)
  assert.match(await levels.last().innerText(), /Scene 0[\s\S]*01–02/)
  assert.equal(await q('.layer-panel .mini img').count(), 2)
  const win = q('.drawing .shared-window')
  const before = await win.boundingBox()
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
  await page.mouse.down()
  await page.mouse.move(before.x + before.width / 2 - 80, before.y + before.height / 2 - 40, {
    steps: 8,
  })
  await page.mouse.up()
  assert.ok((await win.boundingBox()).x < before.x - 75)
  await page.keyboard.press('Control+z')
  assert.ok(Math.abs((await win.boundingBox()).x - before.x) < 1)
  await page.keyboard.press('Control+y')
  await closeEditor(true)
  assert.ok((await read()).scenes[0].marks[0].a[0] < 818)
  await page.keyboard.press('Control+z')
  await q('.status').filter({ hasText: 'Gespeichert' }).waitFor()
  assert.deepEqual(await read(), extended)
  await openLayers(1)
}
