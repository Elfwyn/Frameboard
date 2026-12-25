import { uuid } from './identity'
import { clone, parse, replaceBackground, type Board, type Scene, type Point, type Mark } from './model'
import { motion, transitions } from './motion'

export type Args = Record<string, unknown>
export class Rejected extends Error {}
export function check(value: unknown, reason = 'invalid'): asserts value {
  if (!value) throw new Rejected(reason)
}
export function fields(value: unknown, keys: string): asserts value is Args {
  check(value && typeof value === 'object' && !Array.isArray(value))
  const allowed = keys.split(' ')
  check(Object.keys(value).every((k) => allowed.includes(k)))
}
function text(value: unknown) {
  check(typeof value === 'string' && value.length <= 16000)
  return value
}
function number(value: unknown, min: number, max: number) {
  check(typeof value === 'number' && value >= min && value <= max)
  return value
}
function point(value: unknown): Point {
  check(Array.isArray(value) && value.length === 2)
  return [number(value[0], 0, 1280), number(value[1], 0, 720)]
}
function image(board: Board, id: unknown) {
  const found = board.gallery?.find((g) => g.id === id)
  check(found, 'not_found')
  return found.image
}
function frame(scene: Scene, type: 'start' | 'zoom', value: unknown) {
  check(Array.isArray(value) && value.length === 3)
  const [x, y] = point(value.slice(0, 2))
  const w = number(value[2], 64, 1280)
  const b = point([x + w, y + (w * 9) / 16])
  const existing = scene.marks.find((m) => m.type === type)
  if (existing) Object.assign(existing, { a: [x, y], b })
  else
    scene.marks.push({
      id: uuid(),
      type,
      color: type === 'start' ? '#02816a' : '#d95626',
      width: 4,
      a: [x, y],
      b,
    })
}
function addMark(board: Board, input: unknown): Mark {
  fields(input, 'type a b color width text points galleryId')
  const { type } = input
  check(type === 'pen' || type === 'arrow' || type === 'text' || type === 'pip')
  const color = input.color === undefined ? '#205998' : text(input.color)
  const width = input.width === undefined ? 4 : number(input.width, 1, 50)
  const style = { id: uuid(), color, width }
  if (type === 'pen') {
    fields(input, 'type color width points')
    check(Array.isArray(input.points) && input.points.length >= 2 && input.points.length <= 4096)
    const points = input.points.map(point)
    return { ...style, type, a: points[0], b: points.at(-1)!, points }
  }
  const a = point(input.a),
    b = point(input.b)
  if (type === 'pip') {
    fields(input, 'type a b galleryId')
    check(a[0] < b[0] && a[1] < b[1])
    return { ...style, type, a, b, layer: { image: image(board, input.galleryId) } }
  }
  if (type === 'text') {
    fields(input, 'type a b color width text')
    return { ...style, type, a, b, text: text(input.text) }
  }
  fields(input, 'type a b color width')
  return { ...style, type, a, b }
}

const notes = [
  'title',
  'action',
  'direction',
  'acting',
  'mood',
  'lighting',
  'effects',
  'music',
  'lyrics',
  'shot',
  'sound',
  'dialogue',
] as const
const visual = 'galleryId transition transitionDuration cameraMove add mark'
// Validate a private candidate in full before making exactly one history entry.
export function patch(board: Board, original: Scene, changes: unknown, draft: boolean) {
  fields(changes, draft ? visual : visual + ' ' + notes.join(' ') + ' duration')
  check(Object.keys(changes).length)
  const scene = clone(original)
  for (const key of notes) if (key in changes) scene[key] = text(changes[key])
  if ('duration' in changes) {
    scene.duration = number(changes.duration, 0.01, 86400)
    check(Math.round(scene.duration * 100) / 100 === scene.duration)
  }
  if ('galleryId' in changes) replaceBackground(scene, image(board, changes.galleryId))
  if ('transition' in changes) {
    scene.transition = text(changes.transition)
    check(transitions.includes(scene.transition))
  }
  if ('transitionDuration' in changes)
    scene.transitionDuration = number(changes.transitionDuration, 0.01, scene.duration)
  if ('mark' in changes) {
    const m = changes.mark
    fields(m, 'id remove hidden name opacity rotation')
    const idx = scene.marks.findIndex((mark) => mark.id === text(m.id))
    check(idx >= 0, 'not_found')
    const mark = scene.marks[idx]
    check(!mark.layer?.locked, 'locked')
    if (m.remove === true) {
      fields(m, 'id remove')
      check(!mark.layer?.through, 'linked')
      scene.marks.splice(idx, 1)
      if (mark.layer?.orderId)
        scene.layerOrder = scene.layerOrder?.filter((id) => id !== mark.layer?.orderId)
    } else {
      fields(m, 'id hidden name opacity rotation')
      check(mark.layer)
      if ('name' in m) mark.layer.name = text(m.name)
      if ('hidden' in m) {
        check(typeof m.hidden === 'boolean')
        mark.layer.hidden = m.hidden
      }
      if ('opacity' in m) mark.layer.opacity = number(m.opacity, 0, 1)
      if ('rotation' in m) mark.layer.rotation = number(m.rotation, -180, 180)
    }
  }
  if ('add' in changes) scene.marks.push(addMark(board, changes.add))
  if ('cameraMove' in changes) {
    const input = changes.cameraMove
    fields(input, 'start end curve')
    frame(scene, 'start', input.start)
    frame(scene, 'zoom', input.end)
    const curve = input.curve === undefined ? 'smooth' : input.curve
    check(curve === 'smooth' || curve === 'linear' || curve === 'easeIn' || curve === 'easeOut')
    scene.cameraCue = { curve }
  }
  if ('cameraMove' in changes || motion(original.marks) !== motion(scene.marks))
    scene.camera = motion(scene.marks)
  parse(JSON.stringify({ scenes: [scene], title: '', offset: 0 }))
  return scene
}

export function describe(s: Scene, board: Board) {
  const galleryId = (image?: string) => board.gallery?.find((g) => g.image === image)?.id
  return {
    id: s.id,
    ...Object.fromEntries(notes.map((k) => [k, s[k]])),
    duration: s.duration,
    transition: s.transition,
    transitionDuration: s.transitionDuration,
    camera: s.camera,
    cameraCue: s.cameraCue,
    galleryId: galleryId(s.image),
    hasImage: !!s.image,
    marks: s.marks.map(({ id, type, a, b, color, width, text, points, layer }) => ({
      id,
      type,
      a,
      b,
      color,
      width,
      text,
      points,
      layer: layer && {
        name: layer.name,
        hidden: layer.hidden,
        locked: layer.locked,
        through: layer.through,
        opacity: layer.opacity,
        rotation: layer.rotation,
        galleryId: galleryId(layer.image),
      },
    })),
  }
}
