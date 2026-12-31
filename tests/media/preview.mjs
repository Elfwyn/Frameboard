import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { startBrowser } from '../support/browser.mjs'

const dir = await mkdtemp(path.join(tmpdir(), 'frameboard-preview-'))
process.env.FRAMEBOARD_DIR = dir
const pen = (color) => ({
  type: 'pen',
  color,
  width: 800,
  a: [0, 360],
  b: [1280, 360],
  points: [
    [0, 360],
    [1280, 360],
  ],
})
const { browser, server } = await startBrowser({ port: 5374 })
try {
  const page = await browser.newPage({ locale: 'de-DE' })
  await writeFile(path.join(dir, 'board.json'), JSON.stringify({ title: 'Test', offset: 0, scenes: [] }))
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.brand:enabled').waitFor()
  const pixels = await page.evaluate(
    async ([red, blue]) => {
      const { empty } = await import('/src/project/model.ts')
      const { previewFrames } = await import('/src/export/preview.ts')
      const first = {
        ...empty(),
        duration: 1,
        marks: [red],
        transition: 'Überblendung',
        transitionDuration: 0.4,
      }
      const pip = {
        type: 'pip',
        a: [320, 180],
        b: [960, 540],
        layer: { source: first.id, from: 0.25, to: 0.75 },
      }
      const second = { ...empty(), duration: 1, marks: [blue, pip] }
      const samples = []
      for await (const { canvas, repeat } of previewFrames(
        { offset: 0.2, scenes: [first, second] },
        30,
      )) {
        const ctx = canvas.getContext('2d')
        const at = (x) => [...ctx.getImageData(x, 360, 1, 1).data].slice(0, 3)
        for (let i = 0; i < repeat; i++) samples.push([at(640), at(50)])
      }
      return samples
    },
    [pen('#ff0000'), pen('#0000ff')],
  )
  assert.equal(pixels.length, 66)
  assert.deepEqual(pixels[5][0], [0, 0, 0])
  assert.deepEqual(pixels[6][0], [255, 0, 0])
  assert.ok(Math.abs(pixels[30][0][0] - 128) <= 2 && Math.abs(pixels[30][0][2] - 128) <= 2)
  assert.deepEqual(pixels[36][0], [0, 0, 255])
  assert.deepEqual(pixels[51], [
    [255, 0, 0],
    [0, 0, 255],
  ])
  assert.deepEqual(pixels[65][0], [0, 0, 255])
  console.log('MP4 frame count, lead-in, dissolve and timed layers OK')
} finally {
  await browser.close()
  await server.close()
  await rm(dir, { recursive: true, force: true })
}
