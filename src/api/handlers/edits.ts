import { uuid } from '@/project/identity'
import { clone, type Board, type Scene, type Point, type Mark } from '@/project/model'
import { parse } from '@/project/parse'
import { replaceBackground } from '@/project/artwork'
import { motion, transitions } from '@/project/timeline/motion'
import { curves } from '@/project/layers/effects'
import { notes, bounds, defaults } from '../contract/schema/fields'
import {
  boardChanges,
  draftChanges,
  marks,
  removeMark,
  updateLayer,
  cameraMove,
} from '../contract/schema/sceneChanges'

export type Args = Record<string, unknown>

export class Rejected extends Error {}

/**
 * Reject a failed API precondition.
 * @param value - Condition to assert.
 * @param reason - Error code on failure.
 * @returns Nothing.
 */
export function check(value: unknown, reason = 'invalid'): asserts value {
  if (!value) throw new Rejected(reason)
}

/**
 * Reject non-object payloads and unknown keys.
 * @param value - Candidate value.
 * @param keys - Allowed property map.
 * @returns Nothing.
 */
export function fields(value: unknown, keys: Record<string, unknown>): asserts value is Args {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every((k) => Object.hasOwn(keys, k)))
}

/**
 * Validate a text field.
 * @param value - Candidate value.
 * @returns The checked string.
 */
function text(value: unknown) {
  check(typeof value === 'string' && value.length <= bounds.text)
  return value
}

/**
 * Validate a finite value within bounds.
 * @param value - Candidate value.
 * @param min - Inclusive lower bound.
 * @param max - Inclusive upper bound.
 * @returns The checked number.
 */
function number(value: unknown, min: number, max: number) {
  check(typeof value === 'number' && value >= min && value <= max)
  return value
}

/**
 * Validate a drawing coordinate pair.
 * @param value - Candidate value.
 * @returns The checked point.
 */
function point(value: unknown): Point {
  check(Array.isArray(value) && value.length === 2)
  return [number(value[0], ...bounds.x), number(value[1], ...bounds.y)]
}

/**
 * Resolve a gallery ID to a stored asset.
 * @param board - Current storyboard.
 * @param id - Gallery identifier.
 * @returns The image name.
 */
function image(board: Board, id: unknown) {
  const found = board.gallery?.find((g) => g.id === id)
  check(found, 'not_found')
  return found.image
}

/**
 * Update or clear a camera rectangle.
 * @param scene - Target scene.
 * @param type - Start or end frame.
 * @param value - Requested geometry.
 * @returns Nothing.
 */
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

/**
 * Validate and construct a local drawing mark.
 * @param board - Current storyboard.
 * @param input - Request payload.
 * @returns The new mark.
 */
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
/**
 * Apply permitted changes to a copy of the scene.
 * @param board - Current storyboard.
 * @param original - Unmodified scene.
 * @param changes - Requested field updates.
 * @param draft - Whether to restrict changes to draft fields.
 * @returns The updated scene.
 */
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
