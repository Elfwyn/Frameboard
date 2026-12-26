import { filters } from '@/media/images/filters'
import { framing, entrances } from '@/project/layers/effects'
import {
  type Schema,
  type Properties,
  string,
  boolean,
  integer,
  measure,
  choice,
  object,
  list,
  tuple,
  id,
  galleryId,
  text,
  point,
  style,
} from './fields'
import { segment } from './sceneChanges'
import { confirm, timingFields, look } from './options'

/**
 * Require at least one editable field.
 * @param p - Allowed field schemas.
 * @returns A partial update schema.
 */
export const patchFields = (p: Properties) => ({ ...object(p, []), minProperties: 1 })

/**
 * Allow a setting to be removed.
 * @param v - Setting schema.
 * @returns A schema accepting the setting or its reset value.
 */
export const clearable = (v: Schema) => ({ oneOf: [v, { type: 'null' }] })

const cropRect = object({
  x: measure([-999999, 0]),
  y: measure([-999999, 0]),
  w: measure([1, 1e6]),
  h: measure([1, 1e6]),
})

/**
 * Describe an editable polyline.
 * @param minItems - Minimum vertex count.
 * @returns A bounded point list schema.
 */
const path = (minItems: number) => ({ ...list(point), minItems, maxItems: 4096 })

const rings = { ...list(path(3)), maxItems: 128 }

const layerFields = {
  ...look,
  ...timingFields,
  name: text,
  hidden: boolean,
  locked: boolean,
  through: clearable({ ...id, description: 'Later scene ID. null ends a span.' }),
  behind: boolean,
  fillBox: boolean,
  flip: boolean,
  round: boolean,
  follow: boolean,
  framing: choice(framing),
  entry: choice(entrances),
  travel: clearable(tuple(point, point)),
  placement: clearable(object({ origin: point, scale: measure([0.05, 10]) })),
  galleryId,
  paper: { const: true, description: 'Clear a layer source and use blank paper.' },
  sourceId: { ...id, description: 'Use another scene as the source, including its pen strokes.' },
}

const propertiesForMark = {
  ...style,
  ...segment,
  text,
  points: path(2),
  rings,
  layer: patchFields(layerFields),
}

const seed = object(
  {
    at: point,
    tolerance: { ...integer(0), maximum: 255, default: 36 },
    mode: choice(['replace', 'add', 'subtract']),
    alphaOnly: boolean,
  },
  ['at'],
)

const imageSettings = patchFields({
  filter: choice(filters),
  look: clearable(patchFields(look)),
  crop: { oneOf: [cropRect, choice(['fit', 'fill'])] },
  videoOffset: measure([0, 86400], 'seconds'),
})

export const artCommand = {
  oneOf: [
    object({ kind: { const: 'image' }, settings: imageSettings }),
    object({ kind: { const: 'clear_image' }, confirm }),
    object({ kind: { const: 'camera' }, settings: clearable(patchFields(timingFields)) }),
    object({ kind: { const: 'object' }, markId: string, settings: patchFields(propertiesForMark) }),
    object(
      {
        kind: { const: 'draw' },
        type: choice(['start', 'zoom', 'note', 'split', 'pip']),
        ...segment,
        ...style,
        layer: patchFields(layerFields),
      },
      ['kind', 'type', 'a', 'b'],
    ),
    object({ kind: { const: 'mask' }, points: path(3), rings, layer: patchFields(layerFields) }, [
      'kind',
      'points',
    ]),
    object(
      {
        kind: { const: 'wand' },
        galleryId,
        seeds: { ...list(seed), minItems: 1, maxItems: 16 },
        base: {
          ...choice(['alpha', 'existing']),
          description:
            'Start with nontransparent pixels or current markId contour. existing requires markId and no galleryId.',
        },
        brushes: {
          ...list(
            object({
              mode: choice(['add', 'subtract']),
              radius: { ...integer(2, 'px on 960 × 540 mask'), maximum: 80 },
              points: { ...path(1), maxItems: 256 },
            }),
          ),
          maxItems: 16,
          description: 'Paint after seeds, before invert. Points in 1280 × 720 source coordinates.',
        },
        invert: boolean,
        markId: string,
      },
      ['kind'],
    ),
  ],
  description:
    'One action in 1280 × 720 coordinates. For draw, layer only applies to pip/split. For object, text only on text, points on pen/mask, rings on mask. Use layer.locked=false alone to unlock. behind only on pip and placement only on mask. Choose galleryId or sourceId for pip/split. A paper source uses paper:true to clear an existing source. When changing a mask contour provide at least 3 points. Wand needs a nonempty result and produces up to 65536 points. Cue from < to, fractions across span. Crop covers the frame (1-w ≤ x ≤ 0, 1-h ≤ y ≤ 0). Wand on the original gallery image or current background: first seed replaces without a base, further seeds default to add. markId updates an existing mask.',
}
