/**
 * Capture navigation, camera, layer and preview illustrations.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function captureEditor(fixture) {
  const { board, save, page, wait, q, key, capture, context } = fixture
  // A larger storyboard for the navigation example, using only the same drawings.
  const shots = board.scenes
  board.scenes = Array.from({ length: 60 }, (_, i) => ({ ...shots[i % 4], id: 'shot-' + i }))
  await save()
  await page.reload()
  await wait()
  await q('.rail-counter input').fill('34')
  await key('Enter')
  await page.waitForTimeout(1200)
  await q('#rail-33').hover()
  await capture('leiste')
  board.scenes = shots
  await save()
  await page.reload()
  await wait()
  board.scenes[0].cameraCue = { from: 0.2, to: 0.8 }
  board.scenes[0].marks = [
    { type: 'start', color: '#168463', width: 5, a: [32, 18], b: [1248, 702] },
    { type: 'zoom', color: '#168463', width: 5, a: [696, 102], b: [1272, 426] },
    { type: 'note', color: '#215cc5', width: 6, a: [180, 100], b: [440, 178] },
  ]
  await save()
  await page.reload()
  await wait()
  await q('.frame').click()
  await capture('kamera', '.drawing')
  await context()
  await q('.camera-menu').click()
  await capture('timing', '.cue-fields')
  await key('Escape')
  await key('Escape')
  await q('.done').click()
  delete board.scenes[0].cameraCue
  board.scenes[0].duration = 4
  board.scenes[0].marks = [
    {
      type: 'split',
      a: [650, 0],
      b: [460, 720],
      color: '#974887',
      width: 3,
      layer: { source: 'blick', framing: 'centreCrop' },
    },
    {
      type: 'pip',
      a: [58, 452],
      b: [450, 672],
      color: '#974887',
      width: 3,
      layer: { source: 'ticket', framing: 'centreCrop', entry: 'fadeBoth', from: 0.25, to: 0.75 },
    },
  ]
  await save()
  await page.reload()
  await wait()
  await q('.frame').click()
  await capture('montage', '.drawing')
  // Give the layer popup room to display all timing fields in the illustration.
  await page.setViewportSize({ width: 1366, height: 1700 })
  await context()
  await q('.montage-menu').click()
  await page.locator('.layer-row').last().click()
  await q('.layer-fields .opacity-percent').fill('60')
  await key('Enter')
  await capture('ebene', '.layer-fields')
  for (let n = 0; n < 3; n++) await key('Escape')
  await page.setViewportSize({ width: 1366, height: 900 })
  await key('r')
  await q('.player').waitFor()
  await page.waitForTimeout(1400)
  await key('Space')
  await capture('player')
}
