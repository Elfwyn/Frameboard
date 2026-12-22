import { validLook, svgLook, type ImageLook } from './imageLook'
import type { Mark, Point, Scene } from './model'
import { bounds, clamp, progress } from './motion'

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
export function isLayer(mark: Mark): mark is LayerMark {
  return !!mark.layer && layerTypes.some((type) => type === mark.type)
}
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
export function transitionTime(s: Scene) {
  return Math.min(s.duration, s.transitionDuration ?? Math.min(0.8, s.duration * 0.5))
}

// Clip the 16:9 canvas against the directed, infinite dividing line.
export function splitPoints(m: Mark) {
  const { a, b } = m
  const side = (p: Point) =>
    ((b[1] - a[1]) * (p[0] - a[0]) - (b[0] - a[0]) * (p[1] - a[1])) * (m.layer?.flip ? -1 : 1)
  const corners: Point[] = [
    [0, 0],
    [1280, 0],
    [1280, 720],
    [0, 720],
  ]
  const polygon: Point[] = []
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % 4]
    const u = side(p),
      v = side(q)
    if (u >= 0) polygon.push(p)
    if (Math.sign(u) !== Math.sign(v) && (u < 0 || v < 0)) {
      const t = u / (u - v)
      polygon.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
  })
  return polygon
}
export function layerShape(m: Mark) {
  if (m.type === 'pip') {
    const { x, y, w, h } = bounds(m)
    if (!w || !h) return ''
    return m.layer?.round
      ? `M${x} ${y + h / 2}a${w / 2} ${h / 2} 0 1 0 ${w} 0a${w / 2} ${h / 2} 0 1 0 ${-w} 0Z`
      : `M${x} ${y}h${w}v${h}h${-w}Z`
  }
  const points = m.type === 'split' ? splitPoints(m) : m.points
  return points?.length ? [points, ...(m.rings || [])].map((r) => 'M' + r.join('L') + 'Z').join('') : ''
}
export function maskPoints(mark: Mark) {
  return mark.rings ? [mark.points!, ...mark.rings].flat() : mark.points!
}
export function shapeBox(mark: LayerMark) {
  if (mark.type === 'pip') return bounds(mark)
  const points = mark.type === 'mask' ? maskPoints(mark) : splitPoints(mark)
  if (!points.length) return bounds(mark)
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}
export function maxMotifScale(mark: LayerMark, { w, h } = shapeBox(mark)) {
  const scale = mark.layer.placement?.scale ?? 1
  return w && h ? Math.min(10, (scale * 1280) / w, (scale * 720) / h) : scale
}
export function sizeMotif(mark: LayerMark, factor: number) {
  setMotifScale(mark, (mark.layer.placement?.scale ?? 1) * factor)
}
// Move artwork with the contour. Moving a single vertex still edits the mask only.
export function setMotifScale(mark: LayerMark, scale: number) {
  const box = shapeBox(mark)
  const { x, y, w, h } = box
  if (!w || !h) return
  const { origin = [0, 0], scale: current = 1 } = mark.layer.placement || {}
  const next = clamp(scale, 0.05, maxMotifScale(mark, box))
  if (next === current) return
  const ratio = next / current
  const dx = clamp(x + ((1 - ratio) * w) / 2, 0, 1280 - ratio * w) - ratio * x
  const dy = clamp(y + ((1 - ratio) * h) / 2, 0, 720 - ratio * h) - ratio * y
  const map = ([a, b]: Point): Point => [a * ratio + dx, b * ratio + dy]
  mark.layer.placement = { origin: map(origin), scale: next }
  mark.points = mark.points!.map(map)
  if (mark.rings) mark.rings = mark.rings.map((r) => r.map(map))
  mark.a = map(mark.a)
  mark.b = map(mark.b)
}

const alignment = {
  fullFrame: 'xMidYMid',
  centreCrop: 'xMidYMid',
  leftCrop: 'xMinYMid',
  rightCrop: 'xMaxYMid',
  topCrop: 'xMidYMin',
  bottomCrop: 'xMidYMax',
}
export function motifTransform(mark: LayerMark) {
  if (mark.layer.behind || mark.type === 'split') return
  const { x, y, w, h } = shapeBox(mark)
  return svgLook(mark.layer, x + w / 2, y + h / 2)
}
export function layerState(mark: LayerMark, t?: number) {
  const l = mark.layer
  const { from = 0, to = 1, travel, entry, opacity = 1 } = l
  // The paper shows all planned layers together, including short inserts.
  const staticView = t === undefined
  const u = staticView ? 1 : clamp((t - from) / (to - from), 0, 1)
  const p = staticView ? 0 : progress(t, l)
  const dx = travel ? (travel[1][0] - travel[0][0]) * p : 0
  const dy = travel ? (travel[1][1] - travel[0][1]) * p : 0
  const enter = staticView ? 1 : Math.min(1, u * 4)
  const alpha =
    entry === 'fadeBoth' && !staticView
      ? Math.min(enter, (1 - u) * 4)
      : entry === 'fadeIn' || entry === 'popIn'
        ? enter
        : 1
  const { x, y, w, h } = shapeBox(mark)
  const cx = x + w / 2,
    cy = y + h / 2
  const scale = entry === 'popIn' ? 0.65 + 0.35 * enter : 1
  return {
    active: !l.hidden && (staticView || (t >= from && (t < to || to === 1))),
    alpha: alpha * (l.behind ? 1 : opacity),
    transform:
      'translate(' +
      (dx + cx * (1 - scale)) +
      ' ' +
      (dy + cy * (1 - scale)) +
      ') scale(' +
      scale +
      ')' +
      (motifTransform(mark) || ''),
    wipe: entry === 'wipeIn' ? enter : 1,
    local: p,
    placement:
      mark.type === 'mask' && l.flip && l.placement
        ? 'translate(' + l.placement.origin.join(' ') + ') scale(' + l.placement.scale + ')'
        : undefined,
    align: alignment[l.framing || 'fullFrame'] + ' slice',
    box:
      mark.type === 'pip' || (mark.type === 'split' && l.framing && l.framing !== 'fullFrame')
        ? { x, y, w, h }
        : { x: 0, y: 0, w: 1280, h: 720 },
  }
}
