import { check, type Args } from './edits'
import { type Board, type Scene, type Point, type Mark, clone } from '@/project/model'
import { images, prepareFilter } from '@/project/storage/images'
import { replaceBackground } from '@/project/artwork'
import { parse } from '@/project/parse'
import { type LayerType, type Layer, type Cue, isLayer } from '@/project/layers/effects'
import { type Crop, fillFrame } from '@/media/images/crop'
import { type ImageLook } from '@/media/images/imageLook'
import { type ImageFilter } from '@/media/images/filters'
import { motion } from '@/project/timeline/motion'
import { uuid } from '@/project/identity'
import { card, bitmap, shape, trace } from './tracing'

/**
 * Apply checked source, style and timing settings.
 * @param board - Current storyboard.
 * @param scene - Target scene.
 * @param mark - Drawing mark.
 * @param settings - Layer updates.
 * @returns Nothing.
 */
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

// Operate on a private candidate. Only the caller can commit it after checking
// the grant, workspace, active draft and disk again.
/**
 * Apply one drawing command to a scene copy.
 * @param b - Storyboard being inspected.
 * @param original - Unmodified scene.
 * @param a - Operation arguments.
 * @returns A promise resolving to the validated scene.
 */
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
