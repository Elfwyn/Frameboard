import { videoApi, disposeClips } from './videoServer'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { audioAsset } from './src/audioFormats'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { defineConfig, type Connect } from 'vite'
import vue from '@vitejs/plugin-vue'
import * as fs from 'node:fs/promises'
import path from 'node:path'

// Development and local browser preview share the desktop workspace.
const dir = process.env.FRAMEBOARD_DIR || path.resolve('storyboard')
const board = path.join(dir, 'board.json')
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url != '/_frameboard') return next()
  if (
    req.method !== 'POST' ||
    req.headers['x-frameboard'] !== '1' ||
    (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
  ) {
    res.writeHead(403).end()
    return
  }
  try {
    let raw = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      raw += part
      if (raw.length > 96000000) throw Error('ERR:oversize')
    }
    const { command, name, data, previous, contents } = JSON.parse(raw)
    const read = () => fs.readFile(board, 'utf8')
    if (command === 'read_board') return void res.end(await read())
    if (['read_audio', 'add_audio', 'original_audio', 'decoded_audio'].includes(command)) {
      if (!audioAsset(name)) throw Error('ERR:badFile')
      const folder = path.join(dir, 'audio')
      await fs.mkdir(folder, { recursive: true })
      const file = path.join(folder, name)
      if ((await fs.lstat(folder)).isSymbolicLink()) throw Error('ERR:noLinks')
      if (command === 'add_audio') {
        const bytes = Buffer.from(data, 'base64')
        if (!bytes.length || bytes.length > 70_000_000) throw Error('ERR:audioLimit')
        await fs.writeFile(file, bytes, { flag: 'wx' })
        res.end()
        return
      }
      if (!(await fs.lstat(file)).isFile()) throw Error('ERR:missingAudio')
      if (command === 'original_audio') return void res.end(await fs.readFile(file))
      if (command === 'decoded_audio') {
        try {
          const { stdout } = await promisify(execFile)(
            'ffmpeg',
            [
              '-nostdin',
              '-v',
              'error',
              '-protocol_whitelist',
              'file',
              '-format_whitelist',
              'mov,aac,asf,ogg,wav,flac,aiff,mp3',
              '-i',
              file,
              '-map',
              '0:a:0',
              '-ac',
              '2',
              '-ar',
              '44100',
              '-f',
              'wav',
              'pipe:1',
            ],
            { encoding: 'buffer', timeout: 60000, maxBuffer: 256 * 1024 * 1024 },
          )
          return void res.end(stdout)
        } catch {
          throw Error('ERR:decoding')
        }
      }
      res.end(await fs.readFile(file, 'base64'))
      return
    }
    if (command === 'save_board') {
      const lock = path.join(dir, '.lock')
      const tmp = board + '.tmp'
      await fs.writeFile(lock, '', { flag: 'wx' })
      try {
        await fs.writeFile(tmp, contents)
        if ((await read()) !== previous) throw Error('CONFLICT')
        await fs.rename(tmp, board)
      } finally {
        await fs.unlink(lock)
      }
    } else {
      if (!/^[a-zA-Z0-9._-]+\.(webp|png|jpg|jpeg)$/.test(name)) throw Error('ERR:badFile')
      const file = path.join(dir, 'images', name)
      if (command === 'add_image') await fs.writeFile(file, Buffer.from(data, 'base64'), { flag: 'wx' })
      else if (command === 'read_image' && (await fs.lstat(file)).isFile())
        return void res.end(await fs.readFile(file, 'base64'))
      else throw Error('Befehl ungültig')
    }
    res.end()
  } catch (e) {
    res.writeHead(409).end((e as Error).message)
  }
}
export default defineConfig(({ mode }) => ({
  build: mode === 'lan' ? { outDir: 'dist-editor', rollupOptions: { input: 'editor.html' } } : {},
  plugins: [
    vue({ template: { transformAssetUrls } }),
    quasar(),
    {
      name: 'frameboard',
      configureServer(server) {
        server.httpServer?.once('close', disposeClips)
        server.middlewares.use(videoApi)
        server.middlewares.use(api)
      },
      configurePreviewServer(server) {
        server.httpServer?.once('close', disposeClips)
        server.middlewares.use(videoApi)
        server.middlewares.use(api)
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    cors: false,
    watch: { ignored: ['**/storyboard/**', '**/src-tauri/**'] },
  },
  preview: { cors: false },
}))
