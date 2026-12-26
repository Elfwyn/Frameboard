import assert from 'node:assert/strict'
import path from 'node:path'
import { readFile } from 'node:fs/promises'

/**
 * Verify timestamp handling and audio synchronization.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkTransport(fixture) {
  const { second, dir, png, key, expectFrame, find, status, page, shot, pick, ff, play, read } = fixture

  assert.equal(second.video.timeUs, 2080000)
  assert.deepEqual(await readFile(path.join(dir, 'images', second.image)), png(46))
  await key('End')
  await expectFrame(70)
  await key('ArrowRight')
  await expectFrame(70)
  await key('Home')
  await expectFrame(1)
  console.log('Zeitleiste, Nachbarbilder, variable Bildrate und Videoränder OK')
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  await find('.caption input').last().fill('Umbenannt')
  await find('.caption input').last().blur()
  await status()
  await page.reload()
  await status()
  await find('.switch-view').click()
  await find('.video-badge').nth(1).waitFor()
  assert.match(
    await find('.video-badge').last().getAttribute('title'),
    /VFR · Cut 01.mp4 · Frame 47 · 00:00:02.080000/,
  )
  await shot('video-gallery')
  await find('.sheet-image').last().click()
  await find('.video-credit').filter({ hasText: 'Frame 47' }).waitFor()
  await key('Escape')
  await find('.lightbox').waitFor({ state: 'detached' })
  await find('.concept').last().click({ button: 'right' })
  await pick(page.getByText('Im Quellvideo finden …'))
  await expectFrame(47)
  await find('.ruler span').nth(1).waitFor()
  assert.equal(await find('.grab').isDisabled(), true)
  await find('.clip-title button').click()
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Film-Icon, Metadaten nach Umbenennen und Wiederfinden OK')
  const ts = path.join(dir, 'camera.ts')
  ff([
    '-f',
    'lavfi',
    '-i',
    'testsrc2=size=480x270:rate=24000/1001:duration=2',
    '-f',
    'lavfi',
    '-i',
    'sine=duration=2',
    '-c:v',
    'libx264',
    ts,
  ])
  await pick(find('.video-add'), ts)
  await expectFrame(1)
  await key('End')
  await expectFrame(48)
  await key('Home')
  await expectFrame(1)
  const sound = page.waitForResponse((r) => r.request().headers()['x-action'] === 'sound')
  await play.click()
  assert((await (await sound).text()).length > 10000)
  await expectFrame(48)
  assert.equal(await page.evaluate(() => window.startedClipSound), true)
  assert.equal(await play.getAttribute('aria-pressed'), 'false')
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const transport = (await read()).gallery.at(-1)
  assert.equal(transport.video.frame, 48)
  assert.equal(transport.video.file, 'camera.ts')
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  console.log('Transportstream mit späterem Videostart OK')
}
