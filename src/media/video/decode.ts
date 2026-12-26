import { invoke, isTauri } from '@tauri-apps/api/core'
import { type VideoSource } from '@/project/model'
import { tr } from '@/app/i18n'

/**
 * Format a video timestamp for display.
 * @param us - Timestamp in microseconds.
 * @param precision - Fractional digit count.
 * @returns A timecode string.
 */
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

/**
 * Describe a captured video frame.
 * @param source - Stored video metadata.
 * @returns Source credit text.
 */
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

export const desktop = isTauri()

/**
 * Send a video operation to the development server.
 * @param token - Video session identifier.
 * @param action - Requested action.
 * @param body - Optional video file.
 * @param seek - Seek position in microseconds.
 * @param count - Number of frames requested.
 * @param target - Target timestamp in microseconds.
 * @returns A promise resolving to response text.
 */
export async function request(
  token: string,
  action: string,
  body?: File,
  seek = 0,
  count = 1,
  target = 0,
) {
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

/**
 * Choose the native or browser frame decoder.
 * @param token - Video session identifier.
 * @param seek - Optional seek timestamp in microseconds.
 * @param count - Number of frames requested.
 * @param capture - Whether to decode at full resolution.
 * @param target - Target timestamp in microseconds.
 * @returns A promise for encoded frame or probe data.
 */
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

/**
 * Read clip timing in presentation order.
 * @param token - Video session identifier.
 * @returns A promise resolving to timestamps, stream offset, chapters and container flag.
 */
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

/**
 * Find the frame at a timestamp.
 * @param times - Presentation timestamps in microseconds.
 * @param us - Timestamp in microseconds.
 * @returns The zero-based frame index.
 */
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

/**
 * Decode a contiguous range in presentation order.
 * @param token - Video session identifier.
 * @param index - Inspected video metadata.
 * @param start - First frame index.
 * @param count - Number of frames requested.
 * @param capture - Whether to decode at full resolution.
 * @returns A promise resolving to image URLs keyed by frame index.
 */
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
/**
 * Decode a short audio segment for browser playback.
 * @param token - Video session identifier.
 * @param seek - Seek position in microseconds.
 * @param context - Audio decoding context.
 * @returns A promise resolving to a buffer or undefined if audio is unavailable.
 */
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
