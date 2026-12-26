import assert from 'node:assert/strict'
import { ui } from '../../../tools/release/capture/capture-locale.mjs'

/**
 * Verify layer locks, ordering and editing commands.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkRibbonCommands(fixture) {
  const {
    cmd,
    opacity,
    opacityPercent,
    scale,
    percent,
    control,
    q,
    page,
    shot,
    degrees,
    lea,
    click,
    art,
    b,
    a,
    c,
    tab,
  } = fixture

  await cmd(ui.lockLayer)
  assert.ok(await opacity.isDisabled())
  assert.ok(await opacityPercent.isDisabled())
  assert.ok(await scale.isDisabled())
  assert.ok(await percent.isDisabled())
  assert.ok(await control('mirrorY').isDisabled())
  await cmd(ui.unlockLayer)
  await q('.ribbon-scroll').evaluate((el) => (el.scrollLeft = 0))
  await page.setViewportSize({ width: 580, height: 680 })
  const lastButton = await control('reset-look').boundingBox()
  assert.ok(lastButton.x + lastButton.width < 558)
  await shot('narrow')
  await page.setViewportSize({ width: 1280, height: 840 })
  await q('.drawing').scrollIntoViewIfNeeded()
  const canvas = await q('.drawing').boundingBox()
  await page.mouse.click(canvas.x + (426 * canvas.width) / 1280, canvas.y + (330 * canvas.height) / 720)
  assert.match(await q('.ribbon-context').innerText(), /Mio/)
  assert.notEqual(await percent.inputValue(), '82.5')
  assert.equal(await opacity.inputValue(), '100')
  assert.equal(await opacityPercent.inputValue(), '100')
  assert.equal(await degrees.inputValue(), '0')
  assert.equal(await control('mirrorX').getAttribute('aria-pressed'), 'false')
  await lea()
  assert.equal(await opacityPercent.inputValue(), '34.5')
  await control('reset-look').click()
  assert.equal(await opacityPercent.inputValue(), '100')
  assert.equal(await degrees.inputValue(), '0')
  assert.equal(await percent.inputValue(), '100')
  await cmd(ui.undo)
  assert.equal(await degrees.inputValue(), '-17.4')
  assert.equal(await opacityPercent.inputValue(), '34.5')
  assert.equal(await percent.inputValue(), '82.5')
  await cmd(ui.layers)
  await q('.ribbon-levels').waitFor()
  await page.keyboard.press('Escape')
  await q('.ribbon-levels').waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 940, height: 840 })
  await click('.ribbon-page.next')
  await q('.ribbon-page.prev').waitFor()
  await click('.ribbon-page.prev')
  await q('.ribbon-page.prev').waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 1280, height: 840 })
  await click('.app-ribbon [data-order=backward]')
  assert.deepEqual(await art(), [b, a, c])
  await click('.app-ribbon [data-order=bringToFront]')
  await cmd(ui.properties)
  await q('.q-menu .layer-fields').waitFor()
  await page.keyboard.press('Escape')
  await tab('picture')
  await cmd(ui.cropImage)
  await q('[data-tab=cropImage]').waitFor()
  await cmd(ui.cancel)
  await tab('montage')
  await cmd(ui.traceSource)
  await q('.cutout-picker').waitFor()
  await page.keyboard.press('Escape')
  await tab('drawDirection')
  await shot('tools')
  await click('.fold-ribbon')
  await page.setViewportSize({ width: 1060, height: 536 })
  await q('.drawing').scrollIntoViewIfNeeded()
  for (const y of [0.12, 0.52, 0.9]) {
    const box = await q('.drawing').boundingBox()
    await page.mouse.click(box.x + box.width * 0.656, box.y + box.height * y, { button: 'right' })
    const list = q('.editor-menu')
    await list.waitFor()
    await page.waitForTimeout(330)
    const r = await list.boundingBox()
    assert.ok(r.y >= -0.5 && r.y + r.height <= 536.5, JSON.stringify(r))
    assert.equal(await list.evaluate((m) => m.scrollTop), 0)
    if (y === 0.52) await shot('context')
    await list.evaluate((m) => (m.scrollTop = m.scrollHeight))
    await page.keyboard.press('Escape')
    await list.waitFor({ state: 'detached' })
  }
}
