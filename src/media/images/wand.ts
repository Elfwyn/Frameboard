import type { Point } from '@/project/model'

// Four-neighbour flood fill. Compare to the seed, not to the previous pixel:
// a gradient must not cause the selection to leak across an entire frame.
/**
 * Flood-fill neighboring pixels matching the seed.
 * @param pixels - Source image data.
 * @param x - Seed column.
 * @param y - Seed row.
 * @param tolerance - Maximum difference from the seed.
 * @param alphaOnly - Whether to compare opacity alone.
 * @returns A binary selection mask.
 */
export function contiguous(
  pixels: ImageData,
  x: number,
  y: number,
  tolerance: number,
  alphaOnly = false,
) {
  const { width: w, height: h, data } = pixels
  const queue = new Int32Array(w * h),
    region = new Uint8Array(w * h)
  let head = 0,
    tail = 0
  const seed = y * w + x
  const at = seed * 4
  const r = data[at],
    g = data[at + 1],
    b = data[at + 2],
    a = data[at + 3]
  /**
   * Add an eligible neighbor to the flood-fill queue.
   * @param i - Linear pixel index.
   * @returns Nothing.
   */
  function visit(i: number) {
    if (region[i]) return
    const j = i * 4
    if (alphaOnly) {
      if (a > 15 ? data[j + 3] < Math.max(1, 80 - tolerance) : data[j + 3] > tolerance) return
    } else if (
      Math.max(
        Math.abs(r - data[j]),
        Math.abs(g - data[j + 1]),
        Math.abs(b - data[j + 2]),
        Math.abs(a - data[j + 3]),
      ) > tolerance
    )
      return
    region[i] = 1
    queue[tail++] = i
  }
  visit(seed)
  while (head < tail) {
    const i = queue[head++]
    if (i % w) visit(i - 1)
    if (i % w !== w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i + w < region.length) visit(i + w)
  }
  return region
}

// Iterative Douglas-Peucker simplification keeps the extracted paths editable.
/**
 * Remove redundant contour vertices.
 * @param points - Ordered drawing coordinates.
 * @param epsilon - Permitted geometric deviation.
 * @returns The simplified path.
 */
function simplify(points: Point[], epsilon: number) {
  const last = points.length - 1
  const keep = new Uint8Array(points.length)
  const stack = [0, last]
  keep[0] = 1
  while (stack.length) {
    const hi = stack.pop()!,
      lo = stack.pop()!
    const [x, y] = points[lo]
    const dx = points[hi][0] - x,
      dy = points[hi][1] - y
    const len = dx * dx + dy * dy
    let best = epsilon * epsilon,
      split = -1
    for (let i = lo + 1; i < hi; i++) {
      const a = points[i][0] - x,
        b = points[i][1] - y
      const t = len ? Math.max(0, Math.min(1, (a * dx + b * dy) / len)) : 0
      const distance = (a - t * dx) ** 2 + (b - t * dy) ** 2
      if (distance > best) {
        best = distance
        split = i
      }
    }
    if (split > 0) {
      keep[split] = 1
      stack.push(lo, split, split, hi)
    }
  }
  return points.filter((_, i) => keep[i])
}

// Walk oriented pixel borders with selected pixels on the right. Keeping
// individual rings lets the SVG clip path preserve holes and disconnected areas.
/**
 * Trace disconnected regions and holes.
 * @param mask - Binary selection mask.
 * @param w - Width in pixels.
 * @param h - Height in pixels.
 * @returns Closed contour rings.
 */
export function outlines(mask: Uint8Array, w: number, h: number): Point[][] {
  const stride = w + 1
  const edges = new Uint8Array(stride * (h + 1))
  const step = [1, stride, -1, -stride]
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue
    const x = i % w,
      k = i + Math.floor(i / w)
    if (!mask[i - w]) edges[k] |= 1
    if (x === w - 1 || !mask[i + 1]) edges[k + 1] |= 2
    if (!mask[i + w]) edges[k + stride + 1] |= 4
    if (!x || !mask[i - 1]) edges[k + stride] |= 8
  }
  const rings: { size: number; points: Point[] }[] = []
  for (let start = 0; start < edges.length; start++) {
    while (edges[start]) {
      let k = start,
        d = 0,
        area = 0
      while (!(edges[k] & (1 << d))) d++
      const poly: Point[] = [[k % stride, Math.floor(k / stride)]]
      do {
        edges[k] &= ~(1 << d)
        const prev = k
        k += step[d]
        area += (prev % stride) * Math.floor(k / stride) - (k % stride) * Math.floor(prev / stride)
        if (k === start) break
        const next =
          edges[k] & (1 << ((d + 1) % 4)) ? (d + 1) % 4 : edges[k] & (1 << d) ? d : (d + 3) % 4
        if (next !== d) poly.push([k % stride, Math.floor(k / stride)])
        d = next
      } while (k !== start)
      if (Math.abs(area) < 24) continue
      poly.push(poly[0])
      const points = simplify(poly, 1.35)
      if (points.length >= 3) rings.push({ size: Math.abs(area), points })
    }
  }
  return rings
    .sort((a, b) => b.size - a.size)
    .slice(0, 256)
    .map((r) => r.points)
}

// Rasterise a mask brush segment identically for the editor and local API.
/**
 * Apply a continuous brush segment to a mask.
 * @param region - Mutable selection mask.
 * @param w - Width in pixels.
 * @param h - Height in pixels.
 * @param last - Previous brush point.
 * @param p - Current brush point.
 * @param radius - Brush radius in pixels.
 * @param paint - Whether to add or erase pixels.
 * @returns Nothing.
 */
export function paintRegion(
  region: Uint8Array,
  w: number,
  h: number,
  last: Point,
  p: Point,
  radius: number,
  paint: number,
) {
  const dx = p[0] - last[0],
    dy = p[1] - last[1]
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (radius * 0.4)))
  for (let j = 1; j <= steps; j++) {
    const x = Math.round(last[0] + (dx * j) / steps),
      y = Math.round(last[1] + (dy * j) / steps)
    for (let v = -radius; v <= radius; v++) {
      if (y + v < 0 || y + v >= h) continue
      const span = Math.floor(Math.sqrt(radius ** 2 - v * v))
      region.fill(paint, (y + v) * w + Math.max(0, x - span), (y + v) * w + Math.min(w, x + span + 1))
    }
  }
}
