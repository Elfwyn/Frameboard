import { uuid } from './identity'
import { validLook } from '@/media/images/imageLook'
import { filters } from '@/media/images/filters'
import { validCrop } from '@/media/images/crop'
import { validCue, validLayer, layerTypes } from './layers/effects'
import { tr } from '@/app/i18n'
import { columns, defaults } from './columns'
import { audioAsset } from '@/media/audio/audioFormats'
import { type Point, type Scene, type VideoSource, type Board, empty } from './model'

/**
 * Parse and validate a saved board, applying legacy defaults.
 * @param raw - Serialized input.
 * @returns A normalized storyboard.
 */
export function parse(raw: string): Board {
  const b: Board = JSON.parse(raw)
  b.offset ??= 0
  if (Array.isArray(b.scenes)) for (const scene of b.scenes) scene.lyrics ??= ''
  if (
    b.track !== undefined &&
    (!b.track ||
      typeof b.track.label !== 'string' ||
      !audioAsset(b.track.file) ||
      (b.track.markers !== undefined &&
        (!Array.isArray(b.track.markers) ||
          b.track.markers.some(
            (m, i, marks) =>
              !Number.isFinite(m) ||
              m <= 0 ||
              Math.round(m * 100) / 100 !== m ||
              (i > 0 && m <= marks[i - 1]),
          ))))
  )
    throw Error(tr('badTrack'))
  // Older boards had no saved column selection. Retain their loaded track on first open.
  if (b.columns === undefined) b.columns = b.track ? ['track', 'lyrics', ...defaults] : [...defaults]
  if (
    !Array.isArray(b.columns) ||
    new Set(b.columns).size !== b.columns.length ||
    b.columns.some((key) => !columns.includes(key))
  )
    throw Error(tr('badColumns'))
  /**
   * Check persisted video provenance.
   * @param video - Video metadata.
   * @returns Whether source metadata is invalid.
   */
  const invalidVideo = (video?: VideoSource) =>
    video !== undefined &&
    (!video ||
      typeof video.file !== 'string' ||
      (video.relative !== undefined && typeof video.relative !== 'string') ||
      (video.chapter !== undefined && (!Number.isSafeInteger(video.chapter) || video.chapter < 1)) ||
      (video.chapterTitle !== undefined && typeof video.chapterTitle !== 'string') ||
      !Number.isSafeInteger(video.bytes) ||
      video.bytes < 0 ||
      !Number.isSafeInteger(video.frame) ||
      video.frame < 1 ||
      !Number.isSafeInteger(video.timeUs) ||
      video.timeUs < 0)
  if (
    b.videoSources !== undefined &&
    (!b.videoSources ||
      typeof b.videoSources !== 'object' ||
      Array.isArray(b.videoSources) ||
      Object.entries(b.videoSources).some(
        ([image, source]) => !/^[\w.-]+\.(png|jpe?g|webp)$/.test(image) || invalidVideo(source),
      ))
  )
    throw Error(tr('badBoard'))
  if (
    b.gallery !== undefined &&
    (!Array.isArray(b.gallery) ||
      new Set(b.gallery.map((c) => c.id)).size !== b.gallery.length ||
      b.gallery.some(
        (c) =>
          !c ||
          typeof c.id !== 'string' ||
          typeof c.title !== 'string' ||
          typeof c.image !== 'string' ||
          invalidVideo(c.video) ||
          !/^[\w.-]+\.(png|jpe?g|webp)$/.test(c.image),
      ))
  )
    throw Error(tr('badBoard'))
  const schema = empty()
  /**
   * Check a stored coordinate.
   * @param p - Point in drawing coordinates.
   * @returns Whether the point is valid.
   */
  const point = (p: Point) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
  if (
    !Number.isFinite(b.offset) ||
    b.offset < 0 ||
    typeof b.title !== 'string' ||
    !Array.isArray(b.scenes) ||
    new Set(b.scenes.map((s) => s.id)).size !== b.scenes.length ||
    !b.scenes.every(
      (s) =>
        Object.keys(schema).every(
          (k) => typeof s[k as keyof Scene] === typeof schema[k as keyof Scene],
        ) &&
        s.id &&
        (!s.image || /^[\w.-]+\.(png|jpe?g|webp)$/.test(s.image)) &&
        (s.filter === undefined || (!!s.image && filters.includes(s.filter))) &&
        (s.videoOffset === undefined ||
          (Number.isFinite(s.videoOffset) && s.videoOffset >= 0 && s.videoOffset <= 86400)) &&
        (s.look === undefined || (!!s.image && validLook(s.look))) &&
        (s.crop === undefined || (!!s.image && validCrop(s.crop))) &&
        Number.isFinite(s.duration) &&
        s.duration >= 0.01 &&
        (s.cameraCue === undefined || (!!s.cameraCue && validCue(s.cameraCue))) &&
        (s.transitionDuration === undefined ||
          (Number.isFinite(s.transitionDuration) && s.transitionDuration > 0)) &&
        (s.layerOrder === undefined ||
          (Array.isArray(s.layerOrder) &&
            new Set(s.layerOrder).size === s.layerOrder.length &&
            s.layerOrder.every((id) => id === null || (typeof id === 'string' && id.length > 0)))) &&
        Array.isArray(s.marks) &&
        s.marks.every(
          (m) =>
            (layerTypes.some((type) => type === m.type)
              ? validLayer(m, point)
              : !m.layer && ['pen', 'arrow', 'zoom', 'start', 'note', 'text'].includes(m.type)) &&
            point(m.a) &&
            point(m.b) &&
            Number.isFinite(m.width) &&
            /^#[\da-f]{6}$/i.test(m.color) &&
            (m.type !== 'pen' || m.points?.every(point)) &&
            (m.type !== 'text' || typeof m.text === 'string'),
        ),
    )
  )
    throw Error(tr('badBoard'))
  // Legacy marks gain an ID in memory. Loading alone never writes the board.
  const ids = new Set<string>()
  for (const scene of b.scenes)
    for (const m of scene.marks) {
      if (!m.id || typeof m.id !== 'string' || ids.has(m.id)) m.id = uuid()
      ids.add(m.id)
    }
  return b
}
