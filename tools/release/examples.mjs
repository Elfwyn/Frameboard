import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
const out = 'tmp/pdfs/Beispiele'
await mkdir(out, { recursive: true })
await copyFile('storyboard/images/bahnsteig-clean.webp', path.join(out, 'Bahnsteig.webp'))
await copyFile('storyboard/images/einfahrt-clean.webp', path.join(out, 'Zug.webp'))
const board = JSON.parse(await readFile('src-tauri/assets/example.json', 'utf8'))
const assets = {}
let start = 0,
  chapters = ';FFMETADATA1\n'
const media = []
for (const scene of board.scenes) {
  const file = 'storyboard/images/' + scene.image
  assets[scene.image] = 'data:image/webp;base64,' + (await readFile(file)).toString('base64')
  media.push('-loop', '1', '-framerate', '25', '-t', String(scene.duration), '-i', file)
  chapters +=
    '[CHAPTER]\nTIMEBASE=1/1000\nSTART=' +
    start +
    '\nEND=' +
    (start += scene.duration * 1000) +
    '\ntitle=' +
    scene.title +
    '\n'
}
await writeFile(path.join(out, 'Storyboard 01.frameboard.json'), JSON.stringify({ board, assets }))
await writeFile('tmp/pdfs/chapters.txt', chapters)
const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
const audio = path.join(out, 'Taktspur.mp3')
run([
  '-f',
  'lavfi',
  '-i',
  'aevalsrc=(0.18*sin(2*PI*440*t)+0.05*sin(2*PI*660*t))*exp(-7*mod(t\\,0.5))+0.12*sin(2*PI*220*t)*exp(-4*mod(t\\,2)):s=48000:d=18',
  '-ac',
  '2',
  audio,
])
run([
  ...media,
  '-i',
  audio,
  '-i',
  'tmp/pdfs/chapters.txt',
  '-filter_complex',
  '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[v]',
  '-map',
  '[v]',
  '-map',
  '4:a',
  '-map_chapters',
  '5',
  '-c:v',
  'libx264',
  '-threads',
  '4',
  '-pix_fmt',
  'yuv420p',
  '-g',
  '25',
  '-crf',
  '17',
  '-c:a',
  'aac',
  path.join(out, 'Probefilm.mkv'),
])

// A fully portable reference for the timing exercise. The pulsed soundtrack
// above and the four original illustrations are the only embedded media.
const study = structuredClone(board)
study.title = 'Am Gleis im Takt'
study.track = { file: 'Taktspur.mp3', label: 'Taktspur.mp3', markers: [4.5, 8.5, 12, 14, 16] }
study.columns = ['track', 'lyrics', 'action', 'direction']
for (const [i, shot] of study.scenes.entries()) {
  shot.duration = [4.5, 4, 3.5, 6][i]
  shot.marks = []
  shot.camera = 'Statisch'
  shot.transition = 'Schnitt'
  shot.lyrics = ''
  shot.direction = [
    'Der Bahnsteig bleibt zwölf Sekunden als Hintergrund stehen.',
    'Das Gesicht im Fenster zeigt, worauf sie wartet.',
    'Die Karte ersetzt das Gesicht im selben Fenster.',
    'Das Fenster verschwindet. Die Einfahrt bleibt über die letzten beiden Marken stehen.',
  ][i]
}
study.scenes[0].marks.push({
  type: 'pip',
  a: [818, 440],
  b: [1242, 680],
  color: '#287aab',
  width: 3,
  layer: {
    source: study.scenes[0].id,
    through: study.scenes[2].id,
    behind: true,
    framing: 'centreCrop',
  },
})
await writeFile(
  path.join(out, 'Am Gleis im Takt.frameboard.json'),
  JSON.stringify({
    board: study,
    assets: { ...assets, [study.track.file]: (await readFile(audio)).toString('base64') },
  }),
)
