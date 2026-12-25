import { invoke, isTauri } from '@tauri-apps/api/core'
import type { VideoSource } from './model'
import { tr } from './i18n'

export function timecode(us: number, precision = 3) {
  const s = Math.floor(us / 1e6)
  return (
    [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':') +
    '.' +
    String(us % 1e6)
      .padStart(6, '0')
      .slice(0, precision)
  )
}
export function credit(source: VideoSource) {
  const chapter = source.chapter
    ? [
        tr('chapterN', { n: String(source.chapter) }) +
          (source.chapterTitle ? ' – ' + source.chapterTitle : ''),
      ]
    : []
  return [
    source.relative ?? source.file,
    ...chapter,
    tr('frameNumber', { n: String(source.frame) }),
    timecode(source.timeUs, 6),
  ].join(' · ')
}
export type Clip = { token: string; file: string; bytes: number; relative?: string }
export type Title = { index: number; relative: string; file: string; local?: File }
export type Library = { token: string; titles: Title[] }
export async function chooseFolder(files?: FileList): Promise<Library | undefined> {
  const token = crypto.randomUUID()
  const local = Array.from(files ?? [])
  const names = desktop
    ? await invoke<string[] | null>('pick_folder', { token })
    : local.map((f) => f.webkitRelativePath.split('/').slice(1).join('/') || f.name)
  if (!names) return
  const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const titles = names
    .map((relative, index) => ({
      index,
      relative,
      file: relative.split('/').at(-1)!,
      local: local[index],
    }))
    .filter(
      (t) =>
        desktop ||
        (/\.(mp4|mov|m4v|mkv|avi|webm|flv|wmv|mpg|mpeg|mxf|3gp|ogv|ts|mts|m2ts|vob)$/i.test(t.file) &&
          !/(^|\/)([.@]|#recycle|#snapshot)/.test(t.relative)),
    )
    .sort((a, b) => order.compare(a.relative, b.relative))
  if (!titles.length) throw Error('ERR:emptyFolder')
  return { token, titles }
}
export function closeFolder(library: Library) {
  if (desktop) void invoke('close_folder', { token: library.token })
}
export async function chooseTitle(library: Library, title: Title): Promise<Clip> {
  const token = crypto.randomUUID()
  const { relative, file, index, local } = title
  if (desktop) {
    const bytes = await invoke<number>('select_title', { library: library.token, token, index })
    return { token, file, relative, bytes }
  }
  await request(token, 'open', local)
  return { token, file, relative, bytes: local!.size }
}
export const desktop = isTauri()
async function request(token: string, action: string, body?: File, seek = 0, count = 1, target = 0) {
  const res = await fetch('/_frameboard/video', {
    method: 'POST',
    headers: {
      'X-Frameboard-Video': token,
      'X-Action': action,
      'X-Seek': String(seek),
      'X-Target': String(target),
      'X-Count': String(count),
    },
    body,
  })
  if (!res.ok) throw Error(await res.text())
  return res.text()
}
export async function chooseClip(file?: File): Promise<Clip | undefined> {
  const token = crypto.randomUUID()
  if (desktop) {
    const picked = await invoke<[string, number] | null>('pick_video', { token })
    if (picked) return { token, file: picked[0], bytes: picked[1] }
  } else if (file) {
    await request(token, 'open', file)
    return { token, file: file.name, bytes: file.size }
  }
}
export async function closeClip(token: string) {
  if (desktop) await invoke('close_video', { token })
  else await request(token, 'close')
}
function decode(token: string, seek: number | null, count: number, capture = false, target = 0) {
  if (desktop) return invoke<string>('video_frames', { token, seek, count, capture, target })
  return request(
    token,
    seek === null ? 'probe' : capture ? 'capture' : 'preview',
    undefined,
    seek ?? 0,
    count,
    target,
  )
}
export type Chapter = { name: string; us: number; frame: number }
export async function inspect(token: string) {
  const raw = await decode(token, null, 1)
  const offset = Math.round((Number(raw.match(/^format\|.*?start_time=([^|\n]+)/m)?.[1]) || 0) * 1e6)
  // Packets may arrive in decoding order (B frames). Arrange by presentation time.
  const values: number[] = []
  for (const [, pts, flags] of raw.matchAll(/^packet\|pts_time=([^|\n]+)\|flags=([^|\n]+)/gm)) {
    if (flags.includes('D')) continue
    const us = Math.round(Number(pts) * 1e6) - offset
    if (!Number.isSafeInteger(us)) throw Error('ERR:videoIndex')
    if (us >= 0) values.push(us)
  }
  const times = Float64Array.from(values).sort()
  if (!times.length) throw Error('ERR:videoError')
  for (let i = 1; i < times.length; i++) if (times[i] === times[i - 1]) throw Error('ERR:videoIndex')
  // Chapter timestamps may fall between two actual frame starts.
  const markers: Chapter[] = []
  for (const [, time, name] of raw.matchAll(/^chapter\|start_time=([^|\n]+)(?:\|tag:title=(.*))?$/gim)) {
    const us = Math.round(Number(time) * 1e6)
    if (!Number.isSafeInteger(us) || us < 0 || us > times[times.length - 1] + 1000) continue
    let frame = indexAt(times, us)
    if (times[frame] < us && frame < times.length - 1) frame++
    markers.push({
      us,
      frame,
      name: (name ?? '').replace(/\\(.)/g, (_, s) => (s === 'n' || s === 'r' ? ' ' : s)).trim(),
    })
  }
  const chapters = markers
    .sort((a, b) => a.us - b.us)
    .filter((m, i, a) => !i || a[i - 1].frame !== m.frame)
  return { times, offset, chapters, transport: /^format\|.*?format_name=mpegts/m.test(raw) }
}
export function indexAt(times: Float64Array, us: number) {
  let lo = 0,
    hi = times.length
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (times[mid] <= us) lo = mid
    else hi = mid
  }
  return lo
}
export async function frames(
  token: string,
  index: Awaited<ReturnType<typeof inspect>>,
  start: number,
  count: number,
  capture = false,
) {
  // Keep the original PTS through decoding. Transport streams may start at
  // a nonzero offset and need extra preroll to reach a decodable keyframe.
  const { times, offset, transport } = index
  const target = times[start] + offset
  const seek = Math.max(0, times[start] - (transport ? 2000000 : 1000))
  const rows: [number, string][] = JSON.parse(await decode(token, seek, count, capture, target))
  const result = new Map<number, string>()
  for (const [pts, data] of rows) {
    const us = pts - offset
    const i = indexAt(times, us)
    if (times[i] === us) result.set(i, 'data:image/' + (capture ? 'png' : 'jpeg') + ';base64,' + data)
  }
  return result
}

// Audio is optional. Decode only a short section of the selected video's first
// audio track, independently of the storyboard soundtrack.
export async function clipSound(token: string, seek: number, context: AudioContext) {
  try {
    const pcm = await request(token, 'sound', undefined, seek)
    if (!pcm) return
    const raw = atob(pcm)
    // FFmpeg returns signed interleaved stereo. Bypass the WebKit container
    // decoders, which depend on optional GStreamer plug-ins on Linux.
    const samples = Math.floor(raw.length / 4)
    if (!samples) return
    const buffer = context.createBuffer(2, samples, 44100)
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel)
      for (let i = 0, p = channel * 2; i < samples; i++, p += 4) {
        const value = raw.charCodeAt(p) | (raw.charCodeAt(p + 1) << 8)
        data[i] = (value >= 32768 ? value - 65536 : value) / 32768
      }
    }
    return buffer
  } catch {
    return undefined
  }
}

// Both manual grabs and API captures use the same presentation index and credits.
export type FrameIndex = Awaited<ReturnType<typeof inspect>>
export function frameDetails(clip: Clip, source: FrameIndex, index: number) {
  const { file, bytes, relative } = clip
  const timeUs = source.times[index]
  const chapter = source.chapters.findLastIndex((c) => c.frame <= index)
  return {
    title: file.replace(/\.[^.]*$/, '') + ' · ' + timecode(timeUs),
    video: {
      file,
      bytes,
      relative,
      frame: index + 1,
      timeUs,
      chapter: chapter < 0 ? undefined : chapter + 1,
      chapterTitle: source.chapters[chapter]?.name || undefined,
    },
  }
}
