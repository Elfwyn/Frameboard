import { curves } from '@/project/layers/effects'
import { transitions } from '@/project/timeline/motion'
import {
  notes,
  bounds,
  defaults,
  type Properties,
  boolean,
  numeric,
  measure,
  choice,
  object,
  list,
  galleryId,
  text,
  point,
  camera,
  style,
} from './fields'

export const segment = { a: point, b: point }

export const marks = {
  pen: object(
    {
      type: { const: 'pen' },
      points: { ...list(point), minItems: bounds.points[0], maxItems: bounds.points[1] },
      ...style,
    },
    ['type', 'points'],
  ),
  arrow: object({ type: { const: 'arrow' }, ...segment, ...style }, ['type', 'a', 'b']),
  text: object({ type: { const: 'text' }, ...segment, text, ...style }, ['type', 'a', 'b', 'text']),
  pip: {
    ...object({ type: { const: 'pip' }, ...segment, galleryId }),
    description: 'Top left a, bottom right b. Both coordinates of b must exceed those of a.',
    constraints: ['a[0] < b[0]', 'a[1] < b[1]'],
  },
}

export const layer = {
  name: text,
  hidden: boolean,
  opacity: measure(bounds.opacity, 'fraction'),
  rotation: measure(bounds.rotation, 'degrees'),
}

const markId = { ...text, description: 'Existing unlocked local mark ID from scene.marks' }

export const updateLayer = object({ id: markId, ...layer }, ['id'])

export const removeMark = object({ id: markId, remove: { const: true } })

export const cameraMove = {
  ...object({ start: camera, end: camera, curve: { ...choice(curves), default: defaults.curve } }, [
    'start',
    'end',
  ]),
  description: 'Replace camera timing for the entire scene, reusing existing start and zoom IDs.',
}

const visual = {
  galleryId: {
    ...galleryId,
    description: 'Replace background. Resets crop, look, filter and video offset.',
  },
  transition: choice(transitions),
  transitionDuration: {
    ...numeric,
    minimum: bounds.duration[0],
    maximumFrom: 'resulting scene.duration',
    unit: 'seconds',
  },
  cameraMove,
  add: { oneOf: Object.values(marks), description: 'Append one local mark.' },
  mark: {
    oneOf: [updateLayer, removeMark],
    description:
      'Update an unlocked layer or remove an unlocked local mark. Removal is forbidden for layers spanning scenes.',
  },
}

const noteFields = Object.fromEntries(notes.map((key) => [key, text]))

export const tableFields = {
  ...noteFields,
  duration: { ...measure(bounds.duration, 'seconds'), multipleOf: 0.01 },
}

const { mark, ...creation } = visual

const { galleryId: background, ...withMedia } = creation

/**
 * Require a nonempty scene patch.
 * @param properties - Field schemas keyed by name.
 * @returns The validated object schema.
 */
function changes(properties: Properties) {
  return { ...object(properties, []), minProperties: 1 }
}

export const boardChanges = changes({ ...tableFields, ...visual })

export const draftChanges = changes(visual)

export const createChanges = changes({ ...tableFields, ...creation })

export const mediaChanges = {
  ...changes({ ...tableFields, ...withMedia }),
  description:
    'Omit for gallery only. Supply to append and select a scene using this new picture in one undo step.',
}
