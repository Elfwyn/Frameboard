import { uuid } from './identity'
import { clone, parse, replaceBackground, type Board, type Scene, type Point, type Mark } from './model'
import { motion, transitions } from './motion'
import { curves } from './effects'
import {
  notes,
  boardChanges,
  draftChanges,
  bounds,
  defaults,
  marks,
  removeMark,
  updateLayer,
  cameraMove,
} from './apiContract'

export type Args = Record<string, unknown>
export class Rejected extends Error {}
export function check(value: unknown, reason = 'invalid'): asserts value {
  if (!value) throw new Rejected(reason)
}
export function fields(value: unknown, keys: Record<string, unknown>): asserts value is Args {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every((k) => Object.hasOwn(keys, k)))
}
function text(value: unknown) {
  check(typeof value === 'string' && value.length <= bounds.text)
  return value
}
function number(value: unknown, min: number, max: number) {
  check(typeof value === 'number' && value >= min && value <= max)
  return value
}
function point(value: unknown): Point {
  check(Array.isArray(value) && value.length === 2)
  return [number(value[0], ...bounds.x), number(value[1], ...bounds.y)]
}
function image(board: Board, id: unknown) {
  const found = board.gallery?.find((g) => g.id === id)
  check(found, 'not_found')
  return found.image
}
function frame(scene: Scene, type: 'start' | 'zoom', value: unknown) {
  check(Array.isArray(value) && value.length === 3)
  const [x, y] = point(value.slice(0, 2))
  const w = number(value[2], ...bounds.cameraWidth)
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
  const type = (input as Args | null)?.type
  check(type === 'pen' || type === 'arrow' || type === 'text' || type === 'pip')
  fields(input, marks[type].properties)
  const color = input.color === undefined ? defaults.color : text(input.color)
  const width = input.width === undefined ? defaults.width : number(input.width, ...bounds.width)
  const style = { id: uuid(), color, width }
  if (type === 'pen') {
    check(
      Array.isArray(input.points) &&
        input.points.length >= bounds.points[0] &&
        input.points.length <= bounds.points[1],
    )
    const points = input.points.map(point)
    return { ...style, type, a: points[0], b: points.at(-1)!, points }
  }
  const a = point(input.a),
    b = point(input.b)
  if (type === 'pip') {
    check(a[0] < b[0] && a[1] < b[1])
    return { ...style, type, a, b, layer: { image: image(board, input.galleryId) } }
  }
  if (type === 'text') {
    return { ...style, type, a, b, text: text(input.text) }
  }
  return { ...style, type, a, b }
}

// Validate a private candidate in full before making exactly one history entry.
export function patch(board: Board, original: Scene, changes: unknown, draft: boolean) {
  fields(changes, (draft ? draftChanges : boardChanges).properties)
  check(Object.keys(changes).length)
  const scene = clone(original)
  for (const key of notes) if (key in changes) scene[key] = text(changes[key])
  if ('duration' in changes) {
    scene.duration = number(changes.duration, ...bounds.duration)
    check(Math.round(scene.duration * 100) / 100 === scene.duration)
  }
  if ('galleryId' in changes) replaceBackground(scene, image(board, changes.galleryId))
  if ('transition' in changes) {
    scene.transition = text(changes.transition)
    check(transitions.includes(scene.transition))
  }
  if ('transitionDuration' in changes)
    scene.transitionDuration = number(changes.transitionDuration, bounds.duration[0], scene.duration)
  if ('mark' in changes) {
    const m = changes.mark
    fields(m, (m as Args | null)?.remove === true ? removeMark.properties : updateLayer.properties)
    const idx = scene.marks.findIndex((mark) => mark.id === text(m.id))
    check(idx >= 0, 'not_found')
    const mark = scene.marks[idx]
    check(!mark.layer?.locked, 'locked')
    if (m.remove === true) {
      check(!mark.layer?.through, 'linked')
      scene.marks.splice(idx, 1)
      if (mark.layer?.orderId)
        scene.layerOrder = scene.layerOrder?.filter((id) => id !== mark.layer?.orderId)
    } else {
      check(mark.layer)
      if ('name' in m) mark.layer.name = text(m.name)
      if ('hidden' in m) {
        check(typeof m.hidden === 'boolean')
        mark.layer.hidden = m.hidden
      }
      if ('opacity' in m) mark.layer.opacity = number(m.opacity, ...bounds.opacity)
      if ('rotation' in m) mark.layer.rotation = number(m.rotation, ...bounds.rotation)
    }
  }
  if ('add' in changes) scene.marks.push(addMark(board, changes.add))
  if ('cameraMove' in changes) {
    const input = changes.cameraMove
    fields(input, cameraMove.properties)
    frame(scene, 'start', input.start)
    frame(scene, 'zoom', input.end)
    const curve = input.curve === undefined ? defaults.curve : input.curve
    check(curves.some((c) => c === curve))
    scene.cameraCue = { curve: curve as (typeof curves)[number] }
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
    crop: s.crop,
    filter: s.filter,
    look: s.look,
    videoOffset: s.videoOffset,
    galleryId: galleryId(s.image),
    hasImage: !!s.image,
    marks: s.marks.map(({ id, type, a, b, color, width, text, points, rings, layer }) => ({
      id,
      type,
      a,
      b,
      color,
      width,
      text,
      points,
      rings,
      layer: layer && {
        name: layer.name,
        sourceId: layer.source,
        from: layer.from,
        to: layer.to,
        curve: layer.curve,
        reverse: layer.reverse,
        magnification: layer.magnification,
        entry: layer.entry,
        mirrorX: layer.mirrorX,
        mirrorY: layer.mirrorY,
        travel: layer.travel,
        follow: layer.follow,
        round: layer.round,
        flip: layer.flip,
        framing: layer.framing,
        behind: layer.behind,
        fillBox: layer.fillBox,
        placement: layer.placement,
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
