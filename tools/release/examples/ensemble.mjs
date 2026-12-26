import { layerExample } from './layers.mjs'
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage()
const demo = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
try {
  const sheet = await readFile('tools/release/art/figures.png')
  const cells = await page.evaluate(
    async (url) => {
      const atlas = new Image()
      atlas.src = url
      await atlas.decode()
      return Array.from({ length: 10 }, (_, i) => {
        const canvas = document.createElement('canvas')
        const w = (canvas.width = 296)
        const h = (canvas.height = 496)
        const x = Math.round((((i % 5) + 0.5) * atlas.width) / 5 - w / 2)
        const y = Math.floor(i / 5) * 512 + 8
        canvas.getContext('2d').drawImage(atlas, x, y, w, h, 0, 0, w, h)
        return canvas.toDataURL()
      })
    },
    'data:image/png;base64,' + sheet.toString('base64'),
  )
  const background = await readFile('tools/release/art/platform.png')
  const example = layerExample(demo, 'data:image/png;base64,' + background.toString('base64'), cells)
  await mkdir('output/release', { recursive: true })
  await writeFile(path.join('output/release', 'Zehn Ebenen.frameboard.json'), JSON.stringify(example))
} finally {
  await browser.close()
}
