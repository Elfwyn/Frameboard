import { validLook, type ImageLook } from '@/media/images/imageLook'
import { type Mark, type Point } from '../model'

export const curves = ['smooth', 'linear', 'easeIn', 'easeOut'] as const

export const entrances = ['instant', 'fadeIn', 'fadeBoth', 'wipeIn', 'popIn'] as const

export const framing = [
  'fullFrame',
  'centreCrop',
  'leftCrop',
  'rightCrop',
  'topCrop',
  'bottomCrop',
] as const

export const layerTypes = ['split', 'pip', 'mask'] as const

export type LayerType = (typeof layerTypes)[number]

export type Cue = {
  from?: number
  to?: number
  curve?: (typeof curves)[number]
  reverse?: boolean
  magnification?: number
}

export type Layer = Cue &
  ImageLook & {
    orderId?: string
    through?: string
    behind?: boolean
    source?: string
    image?: string
    name?: string
    locked?: boolean
    // Map points in a traced source frame to their positions on the canvas.
    placement?: { origin: Point; scale: number }
    fillBox?: boolean
    flip?: boolean
    round?: boolean
    entry?: (typeof entrances)[number]
    travel?: [Point, Point]
    hidden?: boolean
    follow?: boolean
    framing?: (typeof framing)[number]
  }

export type LayerMark = Mark & { type: LayerType; layer: Layer }

/**
 * Narrow a mark to a compositing layer.
 * @param mark - Drawing mark.
 * @returns Whether it carries layer data.
 */
export function isLayer(mark: Mark): mark is LayerMark {
  return !!mark.layer && layerTypes.some((type) => type === mark.type)
}

/**
 * Validate normalized timing and easing.
 * @param cue - Timing and easing settings.
 * @returns Whether the cue is supported.
 */
export function validCue(cue: Cue) {
  const { from = 0, to = 1, curve = 'smooth', reverse = false } = cue
  return (
    Number.isFinite(from) &&
    Number.isFinite(to) &&
    from >= 0 &&
    to <= 1 &&
    to > from &&
    curves.includes(curve) &&
    typeof reverse === 'boolean' &&
    (cue.magnification === undefined ||
      (Number.isFinite(cue.magnification) && cue.magnification >= 1 && cue.magnification <= 12))
  )
}

/**
 * Validate layer settings and source geometry.
 * @param m - Drawing mark.
 * @param point - Coordinate validator.
 * @returns Whether the layer is valid.
 */
export function validLayer(m: Mark, point: (p: Point) => boolean) {
  if (!isLayer(m) || typeof m.layer !== 'object') return false
  const { source, image, flip, round, entry = 'instant', travel, hidden, follow } = m.layer
  return (
    validCue(m.layer) &&
    (m.layer.orderId === undefined ||
      (typeof m.layer.orderId === 'string' && m.layer.orderId.length > 0)) &&
    (m.layer.through === undefined || typeof m.layer.through === 'string') &&
    (m.layer.behind === undefined || (m.type === 'pip' && typeof m.layer.behind === 'boolean')) &&
    (m.rings === undefined ||
      (m.type === 'mask' &&
        Array.isArray(m.rings) &&
        m.rings.every((r) => Array.isArray(r) && r.length >= 3 && r.every(point)))) &&
    (m.layer.name === undefined || typeof m.layer.name === 'string') &&
    (m.layer.locked === undefined || typeof m.layer.locked === 'boolean') &&
    (m.layer.fillBox === undefined || typeof m.layer.fillBox === 'boolean') &&
    (m.layer.placement === undefined ||
      (m.type === 'mask' &&
        !!m.layer.placement &&
        point(m.layer.placement.origin) &&
        Number.isFinite(m.layer.placement.scale) &&
        m.layer.placement.scale >= 0.05 &&
        m.layer.placement.scale <= 10)) &&
    framing.includes(m.layer.framing || 'fullFrame') &&
    (source === undefined || typeof source === 'string') &&
    (image === undefined || (typeof image === 'string' && /^[\w.-]+\.(png|jpe?g|webp)$/.test(image))) &&
    [flip, round, hidden, follow].every((v) => v === undefined || typeof v === 'boolean') &&
    validLook(m.layer) &&
    entrances.includes(entry) &&
    (travel === undefined || (Array.isArray(travel) && travel.length === 2 && travel.every(point))) &&
    (m.type !== 'mask' || (Array.isArray(m.points) && m.points.length >= 3 && m.points.every(point)))
  )
}
