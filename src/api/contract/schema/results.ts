import { filters } from '@/media/images/filters'
import { curves, layerTypes, framing, entrances } from '@/project/layers/effects'
import {
  notes,
  bounds,
  string,
  boolean,
  numeric,
  integer,
  measure,
  choice,
  object,
  list,
  tuple,
  id,
  galleryId,
  revision,
} from './fields'

export const time = integer(0, 'µs'),
  frame = integer(1, 'frame (1-based)')

const video = object(
  {
    sourceId: {
      ...string,
      description: 'Matching shared video name, size and relative identity. Omitted if no exact match.',
    },
    frame,
    timeUs: time,
    chapter: integer(1),
  },
  ['frame', 'timeUs'],
)

export const modes = choice(['read', 'write'])

export const fields = {
  version: { const: 1 },
  capabilities: list(string),
  mode: modes,
  revision,
  title: string,
  selected: id,
  draft: id,
  preview: boolean,
  canSave: boolean,
  canUndo: boolean,
  canRedo: boolean,
  scenes: list(object({ id, title: string, duration: { ...numeric, unit: 'seconds' } })),
  gallery: list(object({ id: galleryId, title: string, video }, ['id', 'title'])),
  videos: {
    ...list(
      object({
        id: string,
        file: string,
        chapters: list(object({ number: integer(1), frame, timeUs: time })),
        frames: frame,
        firstUs: time,
        lastUs: time,
      }),
    ),
    maxItems: 1,
  },
}

export const required = Object.keys(fields).filter((k) => k !== 'draft' && k !== 'selected')

export const status = object(fields, required)

export const affected = object({ ...fields, affected: id }, [...required, 'affected'])

export const imported = {
  ...object({ ...fields, affected: id, galleryId }, [...required, 'galleryId']),
  description: 'Updated status plus galleryId. affected is returned when changes created a scene.',
}

const readPoint = tuple(numeric, numeric)

const markResult = object(
  {
    id: string,
    type: choice(['pen', 'arrow', 'text', 'note', 'start', 'zoom', ...layerTypes]),
    a: readPoint,
    b: readPoint,
    color: string,
    width: numeric,
    text: string,
    points: list(readPoint),
    rings: list(list(readPoint)),
    layer: object(
      {
        name: string,
        sourceId: string,
        from: numeric,
        to: numeric,
        curve: choice(curves),
        reverse: boolean,
        magnification: numeric,
        entry: choice(entrances),
        mirrorX: boolean,
        mirrorY: boolean,
        travel: tuple(readPoint, readPoint),
        follow: boolean,
        round: boolean,
        flip: boolean,
        framing: choice(framing),
        behind: boolean,
        fillBox: boolean,
        placement: object({ origin: readPoint, scale: numeric }),
        hidden: boolean,
        locked: boolean,
        through: string,
        opacity: numeric,
        rotation: numeric,
        galleryId,
      },
      [],
    ),
  },
  ['id', 'type', 'a', 'b', 'color', 'width'],
)

const sceneFields = {
  id,
  ...Object.fromEntries(notes.map((k) => [k, string])),
  duration: { ...numeric, unit: 'seconds' },
  transition: string,
  camera: string,
  hasImage: boolean,
  marks: list(markResult),
}

export const scene = object({
  revision,
  draft: boolean,
  scene: object(
    {
      ...sceneFields,
      crop: object({ x: numeric, y: numeric, w: numeric, h: numeric }),
      filter: choice(filters),
      look: object({ mirrorX: boolean, mirrorY: boolean, opacity: numeric, rotation: numeric }, []),
      videoOffset: { ...numeric, unit: 'seconds' },
      transitionDuration: { ...numeric, unit: 'seconds' },
      galleryId,
      cameraCue: {
        type: 'object',
        properties: {
          curve: choice(curves),
          from: measure([0, 1], 'fraction'),
          to: measure([0, 1], 'fraction'),
          reverse: boolean,
          magnification: measure([1, 12]),
        },
      },
    },
    Object.keys(sceneFields),
  ),
})

const edge = { ...integer(1, 'px'), maximum: bounds.previewEdge }

export const picture = object({
  revision,
  mime: { const: 'image/jpeg' },
  width: edge,
  height: edge,
  data: { ...string, contentEncoding: 'base64' },
})
