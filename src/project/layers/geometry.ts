import { type Mark, type Point } from '../model'
import { bounds, clamp } from '../timeline/motion'
import { type LayerMark } from './effects'

// Clip the 16:9 canvas against the directed, infinite dividing line.
/**
 * Clip the canvas against the dividing line.
 * @param m - Drawing mark.
 * @returns The visible polygon.
 */
export function splitPoints(m: Mark) {
  const { a, b } = m
  /**
   * Classify a point relative to the dividing line.
   * @param p - Point in drawing coordinates.
   * @returns The signed cross product.
   */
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

/**
 * Build the clipping geometry for a layer.
 * @param m - Drawing mark.
 * @returns The layer outline.
 */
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

/**
 * Resolve the editable vertices of a mask.
 * @param mark - Drawing mark.
 * @returns The mask coordinates.
 */
export function maskPoints(mark: Mark) {
  return mark.rings ? [mark.points!, ...mark.rings].flat() : mark.points!
}

/**
 * Measure the visible outline of a layer.
 * @param mark - Drawing mark.
 * @returns Its bounding rectangle.
 */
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

/**
 * Compute the maximum scale that fits the motif.
 * @param mark - Drawing mark.
 * @param input1 - Current bounding box ({ w, h }).
 * @returns The scale limit.
 */
export function maxMotifScale(mark: LayerMark, { w, h } = shapeBox(mark)) {
  const scale = mark.layer.placement?.scale ?? 1
  return w && h ? Math.min(10, (scale * 1280) / w, (scale * 720) / h) : scale
}

/**
 * Scale the motif relative to its current placement.
 * @param mark - Drawing mark.
 * @param factor - Relative scale.
 * @returns Nothing.
 */
export function sizeMotif(mark: LayerMark, factor: number) {
  setMotifScale(mark, (mark.layer.placement?.scale ?? 1) * factor)
}

// Move artwork with the contour. Moving a single vertex still edits the mask only.
/**
 * Resize the motif while preserving its placement.
 * @param mark - Drawing mark.
 * @param scale - Absolute scale.
 * @returns Nothing.
 */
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
  /**
   * Scale one vertex about the motif center.
   * @param input - Original vertex ([a, b]).
   * @returns The transformed coordinate pair.
   */
  const map = ([a, b]: Point): Point => [a * ratio + dx, b * ratio + dy]
  mark.layer.placement = { origin: map(origin), scale: next }
  mark.points = mark.points!.map(map)
  if (mark.rings) mark.rings = mark.rings.map((r) => r.map(map))
  mark.a = map(mark.a)
  mark.b = map(mark.b)
}

export const alignment = {
  fullFrame: 'xMidYMid',
  centreCrop: 'xMidYMid',
  leftCrop: 'xMinYMid',
  rightCrop: 'xMaxYMid',
  topCrop: 'xMidYMin',
  bottomCrop: 'xMidYMax',
}
