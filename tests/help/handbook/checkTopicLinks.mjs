import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

/**
 * Exercise linked help pages from active editor tools.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkTopicLinks(fixture) {
  const { q, help, press, click, check, page, dir, errors, shot } = fixture

  await q('.image-dialog').waitFor()
  await help('look')
  await press('Escape')
  await q('.image-dialog').waitFor({ state: 'detached' })
  await q('.frame').click({ button: 'right' })
  await click('.edit-strip')
  await q('.asset-dialog').waitFor()
  await help('spans')
  await press('Escape')
  await q('.asset-dialog').waitFor({ state: 'detached' })
  await click('.timestamp input')
  await help('times')
  await click('.action textarea')
  await help('notes')
  await click('.frame')
  await help('editor')
  await click('.layers-tab')
  await help('manage')
  await q('.layer-panel').waitFor()
  await click('.layers-tab')
  /**
   * Open the drawing context menu.
   * @returns A promise for the context click.
   */
  const context = () => q('.drawing').click({ button: 'right', position: { x: 50, y: 110 } })
  await context()
  await click('.open-handbook')
  await check('editor')
  await press('Escape')
  await page.waitForTimeout(300)
  await context()
  await page.getByText('Bild zuschneiden').first().click()
  await q('.accept-crop').waitFor()
  await help('crop')
  await q('.accept-crop').waitFor()
  await press('Escape')
  await q('.gallery-tab').hover()
  await q('.gallery-strip button').click({ button: 'right' })
  await click('[data-source-tool=wand]')
  await q('.wand-stage canvas').waitFor()
  await page.mouse.move(4, 4)
  await help('wand')
  await q('.wand-stage').waitFor()
  await press('Escape')
  await context()
  await click('.camera-menu')
  await q('[data-help-panel=cue]').waitFor()
  await help('cue')
  await page.mouse.click(10, 10)
  await page.waitForTimeout(300)
  await press('r')
  await q('.player').waitFor()
  await help('preview')
  await q('.player').waitFor()
  const pos = await q('.controls span').textContent()
  await page.waitForTimeout(350)
  assert.equal(await q('.controls span').textContent(), pos)
  await press('Escape')
  await q('.editor').waitFor()
  await click('.done')
  await click('.switch-view')
  await q('.gallery').waitFor()
  await help('gallery')
  const film = path.join(dir, 'test.mkv')
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=s=320x180:r=25:d=8',
    '-threads',
    '2',
    '-c:v',
    'libx264',
    film,
  ])
  const chooser = page.waitForEvent('filechooser')
  await click('.video-add')
  await (await chooser).setFiles(film)
  await q('.clip-preview img[data-loaded=true]').waitFor()
  await press('k')
  await page.waitForTimeout(400)
  await help('mark')
  await q('.scrubber').waitFor()
  const frame = await q('.frame-number').inputValue()
  await page.waitForTimeout(400)
  assert.equal(await q('.frame-number').inputValue(), frame)
  await press('Escape')
  await q('.scrubber').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('All handbook pages, menu, search, F1, Escape, playback and draft preservation OK')
}
