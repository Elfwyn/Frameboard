import type { Cue } from '../layers/effects'
import type { Mark, Point, Scene } from '../model'
export const transitions = [
  'Schnitt',
  'Überblendung',
  'Schwarzblende',
  'Weißblende',
  'Wischblende rechts',
  'Wischblende links',
  'Diagonalblende',
  'Irisblende',
  'Schieben links',
  'Schieben rechts',
]
/**
 * Limit the outgoing effect to the shot duration.
 * @param s - Scene being edited.
 * @returns Transition duration in seconds.
 */
export function transitionTime(s: Scene) {
  return Math.min(s.duration, s.transitionDuration ?? Math.min(0.8, s.duration * 0.5))
}

/**
 * Limit a numeric value to a closed interval.
 * @param n - Numeric value.
 * @param min - Inclusive lower bound.
 * @param max - Inclusive upper bound.
 * @returns The bounded value.
 */
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
/**
 * Measure the rectangle between mark endpoints.
 * @param m - Drawing mark.
 * @returns Its origin and size.
 */
export const bounds = (m: Mark) => ({
  x: Math.min(m.a[0], m.b[0]),
  y: Math.min(m.a[1], m.b[1]),
  w: Math.abs(m.a[0] - m.b[0]),
  h: Math.abs(m.a[1] - m.b[1]),
})
/**
 * Infer the camera direction from drawing guides.
 * @param marks - Scene annotations.
 * @returns The stored movement label.
 */
export function motion(marks: Mark[]) {
  const start = marks.find((m) => m.type === 'start'),
    end = marks.find((m) => m.type === 'zoom')
  const arrow = marks.find((m) => m.type === 'arrow')
  if (start || end) return start && end ? 'Kamerafahrt' : start ? 'Zoom aus' : 'Zoom ein'
  if (!arrow) return 'Statisch'
  const dx = arrow.b[0] - arrow.a[0],
    dy = arrow.b[1] - arrow.a[1]
  return (
    'Schwenk ' +
    (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'rechts' : 'links') : dy > 0 ? 'abwärts' : 'aufwärts')
  )
}
// Normalised 16:9 crop. Interpolating the crop keeps all edges within the sketch.
/**
 * Fit a camera guide into the canvas.
 * @param mark - Drawing mark.
 * @returns Normalized origin and size.
 */
function crop(mark?: Mark) {
  if (!mark) return [0, 0, 1]
  const { x, y, w, h } = bounds(mark)
  const size = clamp(Math.max(w / 1280, h / 720), 0.05, 1)
  return [
    clamp((x + w / 2) / 1280 - size / 2, 0, 1 - size),
    clamp((y + h / 2) / 720 - size / 2, 0, 1 - size),
    size,
  ]
}
/**
 * Interpolate the active camera framing.
 * @param scene - Target scene.
 * @param t - Normalized scene time.
 * @returns Normalized crop origin and size.
 */
export function cameraCrop(scene: Scene, t: number) {
  const first = scene.marks.find((m) => m.type === 'start'),
    last = scene.marks.find((m) => m.type === 'zoom')
  const arrow = scene.marks.find((m) => m.type === 'arrow')
  let from = crop(first),
    to = crop(last)
  if (arrow && !first && !last) {
    const dx = (arrow.b[0] - arrow.a[0]) / 1280,
      dy = (arrow.b[1] - arrow.a[1]) / 720
    const travel = Math.max(Math.abs(dx), Math.abs(dy), 0.001),
      edge = Math.min(0.48, travel)
    if (scene.cameraCue?.magnification) {
      const size = 1 / scene.cameraCue.magnification
      /**
       * Center a fixed camera crop at an arrow endpoint.
       * @param p - Point in drawing coordinates.
       * @returns The bounded crop.
       */
      const center = (p: [number, number]) => [
        clamp(p[0] / 1280 - size / 2, 0, 1 - size),
        clamp(p[1] / 720 - size / 2, 0, 1 - size),
        size,
      ]
      from = center(arrow.a)
      to = center(arrow.b)
    } else {
      from = [(edge / 2) * (1 - dx / travel), (edge / 2) * (1 - dy / travel), 1 - edge]
      to = [edge - from[0], edge - from[1], 1 - edge]
    }
  }
  t = progress(t, scene.cameraCue)
  const [x, y, size] = from.map((n, i) => n + (to[i] - n) * t)
  return { x, y, size }
}

export function cameraTransform(scene: Scene, t: number) {
  const { x, y, size } = cameraCrop(scene, t)
  return 'scale(' + 1 / size + ') translate(' + -100 * x + '%,' + -100 * y + '%)'
}

/**
 * Evaluate a timed easing curve.
 * @param t - Normalized scene time.
 * @param cue - Timing and easing settings.
 * @returns Progress between zero and one.
 */
export function progress(t: number, cue: Cue = {}) {
  const { from = 0, to = 1, curve = 'smooth', reverse } = cue
  const u = clamp((t - from) / (to - from), 0, 1)
  const p =
    curve === 'smooth'
      ? u * u * (3 - 2 * u)
      : curve === 'easeIn'
        ? u * u
        : curve === 'easeOut'
          ? 1 - (1 - u) ** 2
          : u
  return reverse ? 1 - p : p
}

/** Shared transition geometry in fractions of the preview frame. */
export function transitionAt(scene: Scene, elapsed: number, next?: Scene) {
  const kind = scene.transition
  const u = clamp(1 - (scene.duration - elapsed) / transitionTime(scene), 0, 1)
  const fade = kind === 'Weißblende' ? 'white' : kind === 'Schwarzblende' ? 'black' : undefined
  const push = !next ? 0 : kind === 'Schieben rechts' ? 1 : kind === 'Schieben links' ? -1 : 0
  let polygon: Point[] | undefined
  if (kind === 'Wischblende rechts')
    polygon = [
      [0, 0],
      [u, 0],
      [u, 1],
      [0, 1],
    ]
  if (kind === 'Wischblende links')
    polygon = [
      [1 - u, 0],
      [1, 0],
      [1, 1],
      [1 - u, 1],
    ]
  if (kind === 'Diagonalblende')
    polygon = [
      [0, 0],
      [2 * u, 0],
      [0, 2 * u],
    ]
  const radius = kind === 'Irisblende' ? 0.71 * u : undefined
  return {
    composite: !!next && kind !== 'Schnitt' && u > 0,
    fade,
    fadeOpacity: next ? 1 - Math.abs(2 * u - 1) : u,
    outgoingX: push * u,
    incomingX: push * (u - 1),
    opacity: fade
      ? Number(u >= 0.5)
      : kind === 'Überblendung'
        ? u
        : Number(!!(push || polygon || radius)),
    polygon,
    radius,
  }
}
