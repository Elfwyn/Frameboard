// Local Vite preview only. Native Frameboard reads the picker-selected file in place.
import { type Connect } from 'vite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { mkdtemp, rm, readdir, readFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import profiles from './src-tauri/src/media/video/decode/video-args.json'

const sessions = new Map<string, { dir: string; abort: AbortController; timer: NodeJS.Timeout }>()
/**
 * Remove temporary media files for an expired session.
 * @param dir - Session directory.
 * @returns The cleanup promise.
 */
const clean = (dir: string) => rm(dir, { recursive: true, force: true })
/**
 * Release a video session and its temporary files.
 * @param token - Video session identifier.
 * @returns A promise that resolves on completion.
 */
async function close(token: string) {
  const session = sessions.get(token)
  if (!session) return
  sessions.delete(token)
  clearTimeout(session.timer)
  session.abort.abort()
  await clean(session.dir)
}
/**
 * Release all development server video sessions.
 * @returns Nothing.
 */
export function disposeClips() {
  for (const token of sessions.keys()) void close(token)
}
/**
 * Handle a local video request or pass control downstream.
 * @param req - Incoming request.
 * @param res - Outgoing response.
 * @param next - Next middleware.
 * @returns A promise resolving to the middleware result.
 */
export const videoApi: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url !== '/_frameboard/video') return next()
  const token = String(req.headers['x-frameboard-video'])
  if (
    req.method !== 'POST' ||
    !/^[a-f0-9-]{36}$/.test(token) ||
    !req.headers.origin ||
    new URL(req.headers.origin).host !== req.headers.host
  ) {
    res.writeHead(403).end()
    return
  }
  const action = req.headers['x-action']
  try {
    if (action === 'close') {
      await close(token)
      res.end()
      return
    }
    if (action === 'open') {
      if (sessions.has(token)) throw Error()
      const dir = await mkdtemp(join(tmpdir(), 'frameboard-clip-'))
      const abort = new AbortController()
      sessions.set(token, { dir, abort, timer: setTimeout(() => void close(token), 3600000).unref() })
      try {
        await pipeline(req, createWriteStream(join(dir, 'source')), { signal: abort.signal })
      } catch (e) {
        await close(token)
        throw e
      }
      res.end()
      return
    }
    const session = sessions.get(token)
    if (!session) throw Error()
    session.timer.refresh()
    const { dir, abort } = session
    const probe = action === 'probe'
    const seek = Number(req.headers['x-seek'])
    const count = Number(req.headers['x-count'])
    const target = Number(req.headers['x-target'])
    if (
      !probe &&
      (!Number.isSafeInteger(target) ||
        !Number.isSafeInteger(seek) ||
        seek < 0 ||
        !Number.isInteger(count) ||
        count < 1 ||
        count > 17)
    )
      throw Error()
    const cwd = await mkdtemp(join(dir, 'frames-'))
    try {
      const args =
        action === 'sound'
          ? [...profiles.soundSeek, ...profiles.input, ...profiles.sound]
          : probe
            ? [...profiles.probe, ...profiles.input]
            : [
                ...profiles.seek,
                ...profiles.input,
                ...profiles.output,
                ...(action === 'capture' ? profiles.capture : profiles.preview),
              ]
      const params: Record<string, string> = {
        '@file': join(dir, 'source'),
        '@seconds': (seek / 1e6).toFixed(6),
        '@count': String(count),
      }
      const { stdout } = await promisify(execFile)(
        probe ? 'ffprobe' : 'ffmpeg',
        args.map((k) => params[k] ?? k.replace('@target', String(target))),
        { cwd, timeout: probe ? 900000 : 45000, signal: abort.signal, maxBuffer: 160 * 1024 * 1024 },
      )
      if (action === 'sound') res.end(await readFile(join(cwd, 'sound.pcm'), 'base64'))
      else if (probe) res.end(stdout)
      else
        res.end(
          JSON.stringify(
            await Promise.all(
              (await readdir(cwd)).map(async (name) => [
                parseInt(name),
                await readFile(join(cwd, name), 'base64'),
              ]),
            ),
          ),
        )
    } finally {
      await clean(cwd)
    }
  } catch (e) {
    if (action === 'sound') {
      res.end()
      return
    }
    res
      .writeHead(409)
      .end((e as NodeJS.ErrnoException).code === 'ENOENT' ? 'ERR:videoTools' : 'ERR:videoError')
  }
}
