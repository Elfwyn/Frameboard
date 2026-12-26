import assert from 'node:assert/strict'
import path from 'node:path'
import { readFile } from 'node:fs/promises'

/**
 * Verify source playback, frame reuse and cleanup.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkPlayback(fixture) {
  const {
    find,
    page,
    status,
    read,
    chapter,
    second,
    pick,
    expectFrame,
    key,
    play,
    frameNumber,
    dir,
    png,
    errors,
    shot,
  } = fixture

  assert.match(await find('.video-badge').last().getAttribute('title'), /Kapitel 2/)
  console.log('Ordnerauswahl, Suche, MKV-Kapitel, Frame und Titelwechsel OK')

  await find('.brand').click()
  const download = page.waitForEvent('download')
  await page.getByText('Projekt exportieren').first().click()
  const packed = await (await download).path()
  await find('input[accept=".json"]').setInputFiles(packed)
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await find('.scene').first().waitFor()
  await status()
  const restored = await read()
  assert.deepEqual(restored.gallery.at(-1).video, chapter.video)
  assert.deepEqual(restored.gallery[1].video, second.video)
  assert.notEqual(restored.gallery[1].image, second.image)
  assert.equal(restored.gallery[1].title, 'Umbenannt')
  console.log('Quellinformationen nach Projekttransfer OK')
  const plan = await page.evaluate(async ({ gallery, scenes }) => {
    const { cutPlan } = await import('/src/project/timeline/cutPlan.ts')
    const a = gallery[1],
      b = gallery.at(-1)
    return cutPlan({
      offset: 0.5,
      gallery: [a],
      videoSources: { [b.image]: b.video },
      scenes: [
        {
          ...scenes[0],
          id: 'a',
          image: a.image,
          duration: 1.75,
          transition: 'Überblendung',
          transitionDuration: 0.65,
        },
        {
          ...scenes[0],
          id: 'b',
          image: b.image,
          duration: 0.24,
          transition: 'Schnitt',
          marks: [
            { type: 'pip', layer: { source: 'a' } },
            { type: 'mask', layer: { image: a.image, hidden: true } },
          ],
        },
        { ...scenes[0], id: 'c', image: '', duration: 2, transition: 'Wischblende links' },
      ],
    })
  }, restored)
  assert.deepEqual(
    plan.map((s) => [s.startUs, s.durationUs, s.headUs, s.tailUs]),
    [
      [500000, 1750000, 0, 650000],
      [2250000, 240000, 650000, 0],
      [2490000, 2000000, 0, 0],
    ],
  )
  assert.deepEqual(plan[1].clips, [
    { role: 'main', source: chapter.video },
    { role: 'pip-1', source: second.video },
  ])
  assert.deepEqual(plan[2].clips, [])
  console.log('Schnittplan mit Blenden, kurzen Szenen und Videoebenen OK')
  await find('.switch-view').click()
  await pick(find('.video-add'))
  await expectFrame(1)
  await key('Shift+ArrowRight')
  await key('Shift+ArrowRight')
  await expectFrame(21)
  await play.click()
  await page.waitForFunction(() => Number(document.querySelector('.frame-number').value) > 25)
  await play.click()
  const freeze = await frameNumber()
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const still = (await read()).gallery.at(-1)
  assert.equal(still.video.frame, freeze)
  assert.deepEqual(await readFile(path.join(dir, 'images', still.image)), png(freeze - 1))
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Tonspur und pixelgenauer Export des pausierten Bilds OK')
  assert.deepEqual(errors, [])
}
