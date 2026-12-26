import path from 'node:path'
import assert from 'node:assert/strict'
import { ui } from '../../../tools/release/capture/capture-locale.mjs'

/**
 * Test ribbon layer controls, drag grouping and undo.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to locators for subsequent appearance checks.
 */
export async function checkLayerTools(fixture) {
  const { q, cmd, page, shot } = fixture

  // One continuous slider drag is one edit. The controls remain directly
  // accessible after undo and bind to the figure actually picked.
  /**
   * Locate a selected layer control.
   * @param name - Control class.
   * @returns The matching locator.
   */
  const control = (name) => q('.app-ribbon .inline-look .' + name)
  const opacity = control('image-opacity')
  const opacityPercent = control('opacity-percent')
  const rotation = control('image-rotation')
  const degrees = control('degrees')
  const scale = control('image-scale')
  const percent = control('scale-percent')
  /**
   * Set the selected motif size.
   * @param value - Requested size.
   * @returns A promise that resolves on completion.
   */
  const setSize = async (value) => {
    await percent.fill(value)
    await percent.press('Enter')
  }
  /**
   * Read the motif bounding box.
   * @returns A promise resolving to the width in canvas units.
   */
  const width = async () => Number(await q('.motif-box').getAttribute('width'))
  const original = await width()
  assert.equal(await percent.inputValue(), '100')
  await setSize('')
  assert.equal(await percent.inputValue(), '100')
  await setSize('0')
  assert.equal(await percent.inputValue(), '5')
  await cmd(ui.undo)
  await setSize('9999')
  assert.equal(await percent.inputValue(), await scale.getAttribute('max'))
  assert.ok((await width()) > original)
  await cmd(ui.undo)
  const corner = await q('[data-handle=scale]').boundingBox()
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2)
  await page.mouse.down()
  await page.mouse.move(corner.x + 30, corner.y + 48, { steps: 4 })
  await page.mouse.up()
  assert.ok((await width()) < original)
  assert.equal(Number(await percent.inputValue()), Math.round(((await width()) / original) * 1000) / 10)
  await cmd(ui.undo)
  assert.equal(await percent.inputValue(), '100')
  const track = await scale.boundingBox()
  await page.mouse.move(track.x + track.width * 0.6, track.y + track.height / 2)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width * 0.4, track.y + track.height / 2, { steps: 8 })
  await page.mouse.up()
  assert.equal(await percent.inputValue(), await scale.inputValue())
  assert.ok((await width()) < original * 0.6)
  await page.keyboard.press('Control+z')
  assert.equal(await percent.inputValue(), '100')
  await setSize('82.5')
  assert.equal(await scale.inputValue(), '82.5')
  assert.ok(Math.abs((await width()) / original - 0.825) < 0.00001)
  await cmd(ui.undo)
  assert.equal(await percent.inputValue(), '100')
  await cmd(ui.redo)
  assert.equal(await percent.inputValue(), '82.5')
  const slider = await opacity.boundingBox()
  await page.mouse.move(slider.x + slider.width - 8, slider.y + slider.height / 2)
  await page.mouse.down()
  await page.mouse.move(slider.x + slider.width * 0.38, slider.y + slider.height / 2, { steps: 10 })
  await page.mouse.up()
  const changed = Number(await opacity.inputValue())
  assert.ok(changed > 25 && changed < 50)
  assert.equal(Number(await opacityPercent.inputValue()), changed)
  await page.keyboard.press('Control+z')
  assert.equal(await opacity.inputValue(), '100')
  assert.equal(await opacityPercent.inputValue(), '100')
  await cmd(ui.redo)
  assert.equal(Number(await opacity.inputValue()), changed)
  for (const [typed, expected] of [
    ['', String(changed)],
    ['-10', '0'],
    ['123', '100'],
    ['34.5', '34.5'],
  ]) {
    await opacityPercent.fill(typed)
    await opacityPercent.press('Enter')
    assert.equal(await opacityPercent.inputValue(), expected)
    assert.equal(await opacity.inputValue(), expected)
  }
  await cmd(ui.undo)
  assert.equal(await opacityPercent.inputValue(), '100')
  await cmd(ui.redo)
  assert.equal(await opacityPercent.inputValue(), '34.5')
  await rotation.press('ArrowRight')
  assert.equal(await degrees.inputValue(), '0.1')
  await degrees.fill('-17.4')
  await degrees.press('Enter')
  assert.equal(await rotation.inputValue(), '-17.4')
  await control('mirrorX').click()
  assert.equal(await control('mirrorX').getAttribute('aria-pressed'), 'true')
  await control('mirrorY').click()
  assert.equal(await control('mirrorY').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.q-menu').count(), 0)
  assert.match(
    await q('.drawing .selected-mark').getAttribute('transform'),
    /rotate\(-17.4\) scale\(-1 -1\)/,
  )
  await control('mirrorY').click()
  await shot('layers')
  if (process.env.SHOTS) {
    const { x, y, width, height } = await q('.app-ribbon .inline-look').boundingBox()
    await page.screenshot({
      clip: { x: x - 6, y: y - 2, width: width + 12, height: height + 4 },
      path: path.join(process.env.SHOTS, 'bildregler.png'),
    })
  }
  return { control, opacity, opacityPercent, degrees, scale, percent }
}
