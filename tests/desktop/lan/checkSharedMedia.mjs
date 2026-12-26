import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

/**
 * Check shared source bytes, layer edits, saving and session shutdown.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkSharedMedia(fixture) {
  const { read, dir, q, page, sync, drawing, base, layer, both, desktop, origin, nextPort, errors } =
    fixture

  const item = (await read()).gallery.at(-1)
  assert.deepEqual(
    await readFile(dir + '/project/images/' + item.image),
    await readFile('src-tauri/icons/icon.png'),
  )
  await q('.gallery-tab').tap()
  await page.waitForFunction(() => document.querySelector('.gallery-strip img')?.naturalWidth)
  await page.keyboard.press('Escape')
  await q('.touch-tools button').first().tap()
  await q('.editor .scale').waitFor()
  await page.keyboard.press('0')
  await q('.editor .scale').waitFor({ state: 'detached' })
  await q('[data-tab=montage]').tap()
  await q('.ribbon-command').filter({ hasText: 'content_cut' }).tap()
  await q('.cutout-choice button').first().tap()
  await q('.wand-stage canvas').waitFor()
  await q('.touch-tools button').nth(3).tap()
  await q('.wand-stage canvas').tap()
  await q('.apply-region').tap()
  await sync()
  const mask = await page.evaluate(() =>
    window.received.draft.scene.marks.find((m) => m.type === 'mask'),
  )
  assert(mask.id && mask.points.length >= 3)
  await page.keyboard.press('r')
  await q('.player').waitFor()
  await page.keyboard.press('Escape')
  await q('.player').waitFor({ state: 'detached' })
  const expected = await page.evaluate(() => window.received.draft.scene.marks)
  await q('.editor .done').tap()
  await drawing.waitFor({ state: 'detached' })
  await delay(350)
  const saved = (await read()).scenes[0]
  assert.equal(saved.image, item.image)
  assert.deepEqual(saved.marks, expected)
  assert(saved.action.length > 0)
  assert.equal((await fetch(base)).status, 404)
  assert.equal(saved.marks.find((m) => m.id === layer).layer.rotation, 26)
  assert.deepEqual(
    saved.marks.filter((m) => m.type === 'pen').map((m) => [m.id, m.points.join(' ')]),
    both,
  )
  await desktop('next')
  await drawing.waitFor()
  await q('.layers-tab').tap()
  await q('.level.inherited .name').first().tap()
  await q('.inline-look .image-rotation').fill('-19')
  await sync()
  assert.equal(
    await page.evaluate(
      () => window.received.draft.linked[0].marks.find((m) => m.type === 'pip').layer.rotation,
    ),
    -19,
  )
  await q('.cancel-edit').tap()
  await drawing.waitFor({ state: 'detached' })
  assert.deepEqual((await read()).scenes[0].marks, expected)
  await desktop('stop')
  await delay(300)
  await assert.rejects(fetch(origin))
  const nextShare = await desktop('start')
  assert.equal(new URL(nextShare.link).port, nextPort)
  await desktop('stop')
  console.log('Changed port applies on next start OK')
  assert.deepEqual(errors, [])
  console.log('Access, gallery, original bytes, preview, save, scene switch, discard and stop OK')
}
