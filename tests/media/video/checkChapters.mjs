import assert from 'node:assert/strict'
import path from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

/**
 * Check video libraries and chapter navigation.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to the captured chapter card.
 */
export async function checkChapters(fixture) {
  const { dir, ff, file, pick, find, page, shot, expectFrame, key, status, read, png } = fixture

  const library = path.join(dir, 'Serien')
  const season = path.join(library, 'Staffel 1')
  await mkdir(season, { recursive: true })
  const meta = path.join(dir, 'metadata.txt')
  await writeFile(
    meta,
    `;FFMETADATA1
[CHAPTER]
TIMEBASE=1/1000
START=0
END=1450
title=Ankunft
[CHAPTER]
TIMEBASE=1/1000
START=1450
END=2080
title=Zug | 出発
[CHAPTER]
TIMEBASE=1/1000
START=2080
END=3880
`,
  )
  const episode = path.join(season, 'Folge 2.mkv')
  ff(['-i', file, '-i', meta, '-map', '0:v', '-map_chapters', '1', '-c', 'copy', episode])
  await writeFile(path.join(season, 'Folge 10.mp4'), await readFile(file))
  await writeFile(path.join(season, 'cover.jpeg'), Buffer.from('ignored'))
  await pick(find('.folder-add'), library)
  await find('.library-title').nth(1).waitFor()
  assert.equal(await find('.library-title').count(), 2)
  assert.equal(await find('.library-title b').first().textContent(), 'Folge 2.mkv')
  await page.waitForTimeout(330)
  await shot('video-library')
  await find('.video-library input').fill('staffel 2.mkv')
  await find('.library-title').click()
  await expectFrame(1)
  await find('.chapter-track button').nth(2).waitFor()
  assert.equal(await find('.chapter-track button').count(), 3)
  await key('PageDown')
  await expectFrame(38)
  assert.equal(await find('.clip-time').inputValue(), '00:00:01.480000')
  await key('PageUp')
  await expectFrame(1)
  await find('.chapter-select').click()
  const menu = find('.chapter-options')
  await menu.locator('.q-item').nth(2).waitFor()
  assert.equal(await menu.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(37, 38, 37)')
  assert.equal(
    await menu
      .locator('.q-item')
      .last()
      .evaluate((el) => getComputedStyle(el).color),
    'rgb(255, 252, 240)',
  )
  await page.waitForTimeout(300)
  await shot('video-chapter-menu')
  await menu.locator('.q-item').nth(2).click()
  await menu.waitFor({ state: 'hidden' })
  await expectFrame(47)
  await find('.chapter-track button').nth(1).click()
  await expectFrame(38)
  await shot('video-chapter')
  await key('Space')
  await find('.grab').filter({ hasText: 'In der Galerie' }).waitFor()
  await status()
  const chapter = (await read()).gallery.at(-1)
  assert.equal(chapter.video.chapter, 2)
  assert.equal(chapter.video.chapterTitle, 'Zug | 出発')
  assert.equal(chapter.video.relative, 'Staffel 1/Folge 2.mkv')
  assert.deepEqual(await readFile(path.join(dir, 'images', chapter.image)), png(37))
  await find('.browse-titles').click()
  assert.equal(await find('.video-library input').inputValue(), 'staffel 2.mkv')
  await find('.video-library input').fill('')
  await find('.library-title').nth(1).click()
  await expectFrame(1)
  assert.equal(await find('.chapter-controls').count(), 0)
  await key('Escape')
  await find('.scrubber').waitFor({ state: 'detached' })
  await find('.video-badge')
    .last()
    .filter({ has: find('i') })
    .waitFor()
  return { chapter }
}
