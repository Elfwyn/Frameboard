import { mkdir, readFile, writeFile, mkdtemp } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import '../../../tools/release/examples/ensemble.mjs'

/**
 * Prepare overlapping layers from the bundled example.
 * @returns A promise resolving to the temporary workspace and its test resources.
 */
export async function createOverlapFixture() {
  const dir = await mkdtemp(path.join(tmpdir(), 'fb-overlap-'))
  const file = path.join(dir, 'board.json')
  const { board, assets } = JSON.parse(
    await readFile('output/release/Zehn Ebenen.frameboard.json', 'utf8'),
  )
  board.title = 'Drei am Gleis'
  board.scenes[0].title = 'Drei Reisende'
  board.scenes[0].action = 'Die Reisenden warten auf den Zug.'
  board.scenes[0].direction = 'Wer steht vorn? Ziehe eine Figur in der Ebenenliste nach oben.'
  board.scenes[0].effects = ''
  board.scenes[0].marks = []
  await mkdir(path.join(dir, 'images'))
  for (const [image, data] of Object.entries(assets))
    await writeFile(path.join(dir, 'images', image), Buffer.from(data.split(',')[1], 'base64'))
  await writeFile(file, JSON.stringify(board))
  return { dir, file, assets }
}
