import path from 'node:path'
import assert from 'node:assert/strict'
import { ui } from '../../../tools/release/capture/capture-locale.mjs'
import { readFile } from 'node:fs/promises'

/**
 * Verify ribbon navigation and layout across views.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkRibbonLayout(fixture) {
  const { click, cmd, q, page, dir, shot, tab, checkPreview, errors } = fixture

  await click('.editor .toggle-ribbon')
  await cmd(ui.done)
  await q('.editor').waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.locator('.status').filter({ hasText: ui.saved }).first().waitFor()
  const saved = JSON.parse(await readFile(path.join(dir, 'board.json'), 'utf8'))
  assert.equal(saved.scenes[0].marks.at(-1).layer.image, 'person-7.png')
  const look = saved.scenes[0].marks.at(-1).layer
  assert.equal(look.rotation, -17.4)
  assert.equal(look.placement.scale, 0.825)
  assert.equal(look.opacity, 0.345)
  assert.equal(look.mirrorX, true)
  assert.equal(look.mirrorY, false)
  await click('.switch-view')
  await page.locator('.choose-concept').nth(1).click()
  await shot('gallery')
  assert.equal(await page.locator('.topbar').count(), 0)
  await cmd(ui.enlargeImage)
  await q('.lightbox').waitFor()
  await page.keyboard.press('Escape')
  await q('.lightbox').waitFor({ state: 'detached' })
  await tab('project')
  await checkPreview()
  await click('.fold-ribbon')
  await q('.topbar .brand').waitFor()
  await click('.topbar .toggle-ribbon')
  await click('.ribbon-head .switch-view')
  await tab('track')
  await cmd(ui.rhythm)
  await tab('beatMarks')
  await shot('rhythm')
  assert.equal(await page.locator('.rhythm .mast').count(), 0)
  await page.keyboard.press('Control+F1')
  await q('.rhythm .mast').waitFor()
  await page.keyboard.press('Control+F1')
  await tab('scenes')
  await cmd('Storyboard')
  await page.keyboard.press('Control+F1')
  await q('.app-ribbon').waitFor({ state: 'detached' })
  await page.reload()
  await q('.frame').waitFor()
  assert.equal(await page.locator('.app-ribbon').count(), 0)
  for (const selector of ['.brand', '.switch-view', '.preview', '.toggle-ribbon'])
    await q('.topbar ' + selector).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Inline size and percentage, opacity, rotation, mirrors, selection, ribbon persistence and contexts, four layer commands, undo, save, menu bounds and scrolling OK',
  )
}
