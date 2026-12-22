import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage()
const demo = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const scene = {
  ...demo.scenes[0],
  title: 'Zehn Figuren',
  image: 'platform.png',
  duration: 8,
  marks: [],
  camera: 'Statisch',
  action: 'Zehn Figuren erscheinen zeitversetzt in drei Gruppen.',
  direction: 'Drei Reihen mit eigenen Einsätzen. Die vordere Gruppe erscheint zuletzt.',
  acting: 'Blick in dieselbe Richtung.',
  effects: 'Einblenden, Aufwischen und Bewegung überlagern sich.',
  mood: 'Gespanntes Warten',
}
const board = {
  title: 'Zehn Ebenen',
  scenes: [scene],
  offset: 0,
  gallery: [{ id: 'platform', image: scene.image, title: 'Hintergrund' }],
}
const assets = {
  [scene.image]:
    'data:image/png;base64,' + (await readFile('tools/release/art/' + scene.image)).toString('base64'),
}
// The five-by-two sheet is drawn on transparent paper. Each cell becomes a
// separate raster asset in the project so the gallery can also reuse it.
const cast = [
  ['Noa', 130, 332, 236],
  ['Emil', 309, 324, 258],
  ['Sora', 523, 310, 264],
  ['Yuki', 820, 335, 220],
  ['Lio', 220, 332, 345],
  ['Ari', 656, 326, 337],
  ['Sam', 956, 325, 347],
  ['Lea', 394, 283, 437],
  ['Kian', 1152, 270, 450],
  ['Mio', 74, 330, 390],
]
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
  for (const [i, [name, x, y, h]] of cast.entries()) {
    const image = 'person-' + i + '.png'
    assets[image] = cells[i]
    board.gallery.push({ id: 'person-' + i, title: name, image })
    const w = Math.round((h * 296) / 496)
    const layer = {
      name,
      image,
      from: i < 4 ? 0 : i < 7 ? 0.125 : 0.25,
      to: 1,
      entry: i < 4 ? 'fadeIn' : i < 7 ? 'wipeIn' : 'fadeIn',
    }
    if (i === 7 || i === 8)
      layer.travel = [
        [500, 400],
        [i === 7 ? 555 : 445, 400],
      ]
    scene.marks.push({
      type: 'pip',
      a: [Math.max(0, x - w / 2), y],
      b: [Math.min(1280, x + w / 2), y + h],
      color: '#974887',
      width: 3,
      layer,
    })
  }
  await mkdir('output/release', { recursive: true })
  await writeFile(
    path.join('output/release', 'Zehn Ebenen.frameboard.json'),
    JSON.stringify({ board, assets }),
  )
} finally {
  await browser.close()
}
