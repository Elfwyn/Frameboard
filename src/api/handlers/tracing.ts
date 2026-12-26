import { check, type Args } from './edits'
import { type Board, type Scene, type Point, type Mark } from '@/project/model'
import { images, sceneImage } from '@/project/storage/images'
import { contiguous, outlines, paintRegion } from '@/media/images/wand'

/**
 * Resolve an approved gallery reference.
 * @param b - Storyboard being inspected.
 * @param id - Gallery identifier.
 * @returns The image name stored on the matching gallery entry.
 */
export function card(b: Board, id: unknown) {
  const found = b.gallery?.find((g) => g.id === id)
  check(found, 'not_found')
  return found.image
}

/**
 * Decode an image for pixel sampling.
 * @param src - Image URL.
 * @returns A promise resolving to the loaded image.
 */
export async function bitmap(src?: string) {
  check(src?.startsWith('data:image/'), 'no_image')
  const img = new Image()
  img.src = src!
  await img.decode()
  return img
}

/**
 * Set mark endpoints and contour geometry.
 * @param m - Drawing mark.
 * @param points - Ordered drawing coordinates.
 * @param rings - Additional closed contours.
 * @returns Nothing.
 */
export function shape(m: Mark, points: Point[], rings?: Point[][]) {
  m.points = points
  m.a = [...points[0]]
  m.b = [...points.at(-1)!]
  if (m.type === 'mask') m.rings = rings
}

type Seed = { at: Point; tolerance?: number; mode?: string; alphaOnly?: boolean }

/**
 * Derive editable contours from selected pixels.
 * @param b - Storyboard being inspected.
 * @param s - Scene being edited.
 * @param a - Selection and brush instructions.
 * @param m - Drawing mark.
 * @returns A promise that resolves on completion.
 */
export async function trace(b: Board, s: Scene, a: Args, m: Mark) {
  const name =
    a.galleryId !== undefined ? card(b, a.galleryId) : m.layer?.flip ? m.layer.image : undefined
  const source = m.layer?.flip && m.layer.source ? b.scenes.find((row) => row.id === m.layer?.source) : s
  check(name || source, 'no_image')
  const img = await bitmap(name ? images[name] : sceneImage(source!))
  const c = document.createElement('canvas'),
    w = (c.width = 960),
    h = (c.height = 540)
  const ctx = c.getContext('2d')!
  const k = Math.min(w / img.width, h / img.height)
  if (!name && source?.crop) {
    const { x, y, w: width, h: height } = source.crop
    ctx.drawImage(img, x * w, y * h, width * w, height * h)
  } else
    ctx.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k)
  const pixels = ctx.getImageData(0, 0, w, h)
  const region = new Uint8Array(w * h)
  const placement = m.layer?.placement
  const [ox, oy] = placement?.origin ?? [0, 0]
  const scale = ((placement?.scale ?? 1) * 1280) / w
  if (a.base === 'alpha')
    for (let j = 0; j < region.length; j++) region[j] = Number(pixels.data[4 * j + 3] >= 16)
  if (a.base === 'existing') {
    check(m.points && !a.galleryId)
    ctx.clearRect(0, 0, w, h)
    ctx.beginPath()
    for (const ring of [m.points, ...(m.rings ?? [])]) {
      ring.forEach(([x, y], i) => {
        if (!i) ctx.moveTo((x - ox) / scale, (y - oy) / scale)
        else ctx.lineTo((x - ox) / scale, (y - oy) / scale)
      })
      ctx.closePath()
    }
    ctx.fill('evenodd')
    const mask = ctx.getImageData(0, 0, w, h).data
    for (let i = 0; i < region.length; i++) region[i] = Number(mask[4 * i + 3] > 127)
  }
  for (const [i, seed] of ((a.seeds ?? []) as Seed[]).entries()) {
    const [x, y] = seed.at
    const part = contiguous(
      pixels,
      Math.min(w - 1, Math.floor((x * w) / 1280)),
      Math.min(h - 1, Math.floor((y * h) / 720)),
      seed.tolerance ?? 36,
      seed.alphaOnly,
    )
    if ((!a.base && i === 0) || seed.mode === 'replace') region.set(part)
    else for (let j = 0; j < part.length; j++) if (part[j]) region[j] = Number(seed.mode !== 'subtract')
  }
  for (const stroke of (a.brushes ?? []) as { points: Point[]; radius: number; mode: string }[]) {
    let last: Point | undefined
    for (const [x, y] of stroke.points) {
      const p: Point = [
        Math.min(w - 1, Math.floor((x * w) / 1280)),
        Math.min(h - 1, Math.floor((y * h) / 720)),
      ]
      paintRegion(region, w, h, last ?? p, p, stroke.radius, Number(stroke.mode === 'add'))
      last = p
    }
  }
  if (a.invert) for (let i = 0; i < region.length; i++) region[i] ^= 1
  const paths = outlines(region, w, h).map((r) =>
    r.map(([x, y]): Point => [ox + x * scale, oy + y * scale]),
  )
  check(paths.length && paths.reduce((n, r) => n + r.length, 0) <= 65536)
  if (name) {
    m.layer!.image = name
    m.layer!.flip = true
    delete m.layer!.source
  }
  shape(m, paths[0], paths.slice(1))
}
