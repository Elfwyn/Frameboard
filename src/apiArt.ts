import { check, type Args } from './apiEdits'
import {
  type Board,
  type Scene,
  type Point,
  type Mark,
  clone,
  images,
  prepareFilter,
  replaceBackground,
  sceneImage,
  parse,
} from './model'
import { type LayerType, type Layer, type Cue, isLayer } from './effects'
import { type Crop, fillFrame } from './crop'
import type { ImageLook } from './imageLook'
import type { ImageFilter } from './filters'
import { contiguous, outlines, paintRegion } from './wand'
import { motion } from './motion'
import { uuid } from './identity'

function card(b: Board, id: unknown) {
  const found = b.gallery?.find((g) => g.id === id)
  check(found, 'not_found')
  return found.image
}
async function bitmap(src?: string) {
  check(src?.startsWith('data:image/'), 'no_image')
  const img = new Image()
  img.src = src!
  await img.decode()
  return img
}
function modifyLayer(board: Board, scene: Scene, mark: Mark, settings: Args) {
  check(isLayer(mark))
  const { galleryId, sourceId, paper, ...values } = settings
  const layer = mark.layer
  check([galleryId, sourceId, paper].filter((x) => x !== undefined).length <= 1)
  if (paper) {
    delete layer.image
    delete layer.source
  }
  if (galleryId !== undefined) {
    layer.image = card(board, galleryId)
    delete layer.source
  }
  if (sourceId !== undefined) {
    check(sourceId !== scene.id && board.scenes.some((s) => s.id === sourceId), 'not_found')
    layer.source = sourceId as string
    delete layer.image
  }
  if (values.through != null) {
    const first = board.scenes.findIndex((s) => s.id === scene.id)
    check(board.scenes.findIndex((s) => s.id === values.through) > first, 'not_found')
  }
  for (const [k, v] of Object.entries(values)) {
    if (v === null) delete layer[k as keyof Layer]
    else Object.assign(layer, { [k]: v })
  }
}
function shape(m: Mark, points: Point[], rings?: Point[][]) {
  m.points = points
  m.a = [...points[0]]
  m.b = [...points.at(-1)!]
  if (m.type === 'mask') m.rings = rings
}
type Seed = { at: Point; tolerance?: number; mode?: string; alphaOnly?: boolean }
async function trace(b: Board, s: Scene, a: Args, m: Mark) {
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

// Operate on a private candidate. Only the caller can commit it after checking
// the grant, workspace, active draft and disk again.
export async function artwork(b: Board, original: Scene, a: Args) {
  const s = clone(original),
    settings = a.settings as Args
  if (a.kind === 'image') {
    check(s.image, 'no_image')
    if ('crop' in settings) {
      if (settings.crop === 'fit') delete s.crop
      else
        s.crop =
          settings.crop === 'fill' ? fillFrame(await bitmap(images[s.image])) : (settings.crop as Crop)
    }
    if ('look' in settings) {
      if (settings.look === null) delete s.look
      else s.look = { ...s.look, ...(settings.look as ImageLook) }
    }
    if ('filter' in settings) {
      const f = settings.filter as ImageFilter
      if (f === 'originalImage') delete s.filter
      else {
        await prepareFilter(s.image, f)
        s.filter = f
      }
    }
    if ('videoOffset' in settings) s.videoOffset = settings.videoOffset as number
  } else if (a.kind === 'clear_image') {
    replaceBackground(s, '')
  } else if (a.kind === 'camera') {
    if (a.settings === null) delete s.cameraCue
    else s.cameraCue = { ...s.cameraCue, ...(settings as Cue) }
  } else if (a.markId !== undefined) {
    const m = s.marks.find((m) => m.id === a.markId)
    check(m, 'not_found')
    if (m.layer?.locked)
      check(
        a.kind === 'object' &&
          Object.keys(settings).length === 1 &&
          settings.layer &&
          Object.keys(settings.layer).length === 1 &&
          (settings.layer as Args).locked === false,
        'locked',
      )
    if (a.kind === 'wand') {
      check(m.type === 'mask')
      await trace(b, s, a, m)
    } else {
      const { layer, text, points, rings, ...style } = settings
      if (text !== undefined) {
        check(m.type === 'text')
        m.text = text as string
      }
      if (points) {
        check((m.type === 'pen' || m.type === 'mask') && !style.a && !style.b)
        shape(m, points as Point[], rings as Point[][] | undefined)
      }
      if (rings) {
        check(m.type === 'mask')
        m.rings = rings as Point[][]
      }
      if (style.a || style.b) check(m.type !== 'pen' && m.type !== 'mask')
      Object.assign(m, style)
      if (layer) modifyLayer(b, s, m, layer as Args)
    }
  } else {
    const type = a.kind === 'draw' ? (a.type as LayerType | 'note' | 'start' | 'zoom') : 'mask'
    const m: Mark = {
      id: uuid(),
      type,
      a: (a.a as Point) ?? [0, 0],
      b: (a.b as Point) ?? [0, 0],
      color: (a.color as string) ?? '#205998',
      width: (a.width as number) ?? 4,
    }
    if (type === 'mask' || type === 'pip' || type === 'split') m.layer = {}
    if (a.layer) modifyLayer(b, s, m, a.layer as Args)
    if (a.kind === 'mask') shape(m, a.points as Point[], a.rings as Point[][] | undefined)
    if (a.kind === 'wand') await trace(b, s, a, m)
    if (type === 'pip' || type === 'split')
      check(m.layer?.source || m.layer?.image || (a.layer as Args | undefined)?.paper, 'no_image')
    if (type === 'zoom' || type === 'start') check(!s.marks.some((v) => v.type === type), 'unchanged')
    s.marks.push(m)
  }
  if (motion(original.marks) !== motion(s.marks)) s.camera = motion(s.marks)
  parse(JSON.stringify({ scenes: [s], title: '', offset: 0 }))
  check(JSON.stringify(s) !== JSON.stringify(original), 'unchanged')
  return s
}
