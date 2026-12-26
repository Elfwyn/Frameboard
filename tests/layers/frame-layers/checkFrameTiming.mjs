import path from 'node:path'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

/**
 * Check video layer timing and exported source ranges.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkFrameTiming(fixture) {
  const { use, draw, q, page, read, base, board, dir, demo, key, file, errors } = fixture

  await use(3, 'pip')
  await draw([
    [238, 110],
    [383, 215],
  ])
  await q('.layers-tab').click()
  assert.equal(await page.locator('.level').count(), 5)
  assert.equal(await page.locator('.scene-level').count(), 1)
  assert.equal(await page.locator('.level small .q-icon').count(), 4)
  await page.mouse.move(10, 40)
  if (process.env.SHOTS) await q('.editor').screenshot({ path: process.env.SHOTS + '/vier-frames.png' })
  await q('.done').click()
  await page.waitForTimeout(750)
  const saved = await read()
  const scene = saved.scenes[0]
  assert.equal(scene.image, base.image)
  assert.deepEqual(
    scene.marks.map((m) => m.type),
    ['mask', 'mask', 'pip', 'pip'],
  )
  assert.ok(scene.marks[0].layer.placement.scale > 1)
  assert.ok(scene.marks[1].layer.placement.origin[0] < -300)
  /**
   * Compute the cut plan inside the test page.
   * @returns A promise for the first shot clips.
   */
  const plan = () =>
    page.evaluate(
      async (b) => (await import('/src/project/timeline/cutPlan.ts')).cutPlan(b)[0].clips,
      saved,
    )
  const clips = await plan()
  assert.deepEqual(
    clips.map((c) => [c.role, c.source.timeUs]),
    [
      ['mask-1', 1000000],
      ['mask-2', 9000000],
      ['pip-3', 5000000],
      ['pip-4', 12000000],
    ],
  )
  assert.deepEqual(
    clips.map((c) => c.source.frame),
    [26, 226, 126, 301],
  )
  scene.marks[1].layer.hidden = true
  assert.equal((await plan()).length, 3)
  delete scene.marks[1].layer.hidden
  if (process.env.SHOTS) {
    const assets = {}
    for (const image of [base.image, ...board.gallery.map((g) => g.image)]) {
      assets[image] =
        'data:image/' +
        image.split('.').pop() +
        ';base64,' +
        (await readFile(path.join(dir, 'images', image))).toString('base64')
    }
    await writeFile(
      path.join(demo, 'Vier Frames.frameboard.json'),
      JSON.stringify({ board: saved, assets }),
    )
  }
  await page.reload()
  await q('.frame img').click()
  await key('r')
  await q('.player').waitFor()
  await key('Space')
  assert.equal(await page.locator('.player [data-layer]').count(), 4)
  if (process.env.SHOTS)
    await q('.player .film').screenshot({ path: process.env.SHOTS + '/vier-vorschau.png' })
  const picker = page.waitForEvent('filechooser')
  await q('.originals').click()
  await (await picker).setFiles(path.resolve(demo, file))
  await page.waitForFunction(
    () => document.querySelectorAll('.film image[href^="data:image/jpeg"]').length === 4,
  )
  await page.waitForTimeout(540)
  await q('.screen').click()
  await page.waitForTimeout(250)
  if (process.env.SHOTS) await q('.player').screenshot({ path: process.env.SHOTS + '/originale.png' })
  assert.deepEqual(errors, [])
  console.log('2 moved video cutouts, resize, 2 PIPs, 4 source frames in cut plan, save and preview OK')
}
