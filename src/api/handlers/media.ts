import { check, patch, Rejected, type Args } from './edits'
import { addImage, images } from '@/project/storage/images'
import { empty, type Concept, type Scene, type Board } from '@/project/model'
import { frames, indexAt } from '@/media/video/decode'
import { frameDetails, type FrameIndex } from '@/media/video/credits'
import { type Clip } from '@/media/video/library'
import { bounds } from '../contract/schema/fields'
import { uuid } from '@/project/identity'

export type SharedVideo = { id: string; clip: Clip; source: FrameIndex }
/**
 * Describe a video without exposing its file path.
 * @param input - Shared video identity and presentation index ({ id, clip, source: { times, chapters } }).
 * @returns Frame and chapter metadata.
 */
export function range({ id, clip, source: { times, chapters } }: SharedVideo) {
  return {
    id,
    file: clip.file,
    frames: times.length,
    chapters: chapters.map(({ frame, us }, i) => ({ number: i + 1, frame: frame + 1, timeUs: us })),
    firstUs: times[0],
    lastUs: times[times.length - 1],
  }
}

// Re-encode only the requested background or gallery asset. Never return
// original bytes, embedded metadata, a filesystem name or a rendered desktop.
/**
 * Create a bounded reference image.
 * @param q - Validated request fields.
 * @param board - Current storyboard.
 * @param target - Optional target scene.
 * @returns A promise resolving to JPEG data and dimensions.
 */
export async function reference(q: Args, board: Board, target?: Scene) {
  check(Object.hasOwn(q, 'id') !== Object.hasOwn(q, 'galleryId'))
  const name = 'id' in q ? target?.image : board.gallery?.find((g) => g.id === q.galleryId)?.image
  check(name && Object.hasOwn(images, name) && images[name]?.startsWith('data:image/'), 'not_found')
  const img = new Image()
  img.src = images[name]
  await img.decode()
  const canvas = document.createElement('canvas')
  const ratio = Math.min(1, bounds.previewEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const width = (canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio)))
  const height = (canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio)))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)
  return { width, height, mime: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.9).split(',')[1] }
}

/**
 * Resolve a capture request to a frame.
 * @param q - Validated request fields.
 * @param input1 - Shared video timing and chapters ({ source: { times, chapters } }).
 * @returns The presentation index.
 */
export function frameIndex(q: Args, { source: { times, chapters } }: SharedVideo) {
  check(Object.hasOwn(q, 'frame') !== Object.hasOwn(q, 'timeUs'))
  if ('frame' in q) {
    const n = q.frame
    check(
      typeof n === 'number' && Number.isSafeInteger(n) && n >= 1 && n <= times.length,
      'out_of_range',
    )
    return n - 1
  }
  const t = q.timeUs
  check(
    typeof t === 'number' && Number.isSafeInteger(t) && t >= times[0] && t <= times[times.length - 1],
    'out_of_range',
  )
  return indexAt(times, t)
}

// Validate the entire requested scene before writing any file. Keep the
// application history in user-owned mode while waiting for asynchronous work.
/**
 * Validate and persist an upload or frame capture.
 * @param q - Validated request fields.
 * @param board - Current storyboard.
 * @param shared - Video granted to this session, if any.
 * @param verify - Callback that rechecks access and the disk revision.
 * @returns A promise resolving to a gallery entry and optional scene.
 */
export async function prepareMedia(
  q: Args,
  board: Board,
  shared: SharedVideo | undefined,
  verify: () => Promise<void>,
) {
  const capture = q.op === 'capture'
  let scene: Scene | undefined
  if ('changes' in q) {
    scene = patch(board, empty(), q.changes, false)
    check(!scene.image)
  }
  let item: Omit<Concept, 'image'>
  let url: string
  if (capture) {
    check(shared, 'video_not_shared')
    check(q.sourceId === shared.id, 'not_found')
    const index = frameIndex(q, shared)
    const details = frameDetails(shared.clip, shared.source, index)
    const v = details.video
    check(
      !board.gallery?.some(
        ({ video: b }) =>
          b &&
          b.file === v.file &&
          b.bytes === v.bytes &&
          (!v.relative || !b.relative || v.relative === b.relative) &&
          b.frame === v.frame &&
          b.timeUs === v.timeUs,
      ),
      'already_captured',
    )
    const result = await frames(shared.clip.token, shared.source, index, 1, true).catch(() => {
      throw new Rejected('video_unavailable')
    })
    const png = result.get(index)
    check(png, 'video_unavailable')
    url = png
    item = { id: uuid(), ...details }
    await verify()
  } else {
    check(typeof q.title === 'string' && q.title.trim() && q.title.length <= bounds.imageTitle)
    check(typeof q.data === 'string' && typeof q.mime === 'string')
    url = 'data:' + q.mime + ';base64,' + q.data
    item = { id: uuid(), title: q.title.trim() }
  }
  const image = await addImage(url)
  await verify()
  if (scene) scene.image = image
  return { concept: { ...item, image }, scene }
}
