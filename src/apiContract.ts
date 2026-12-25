// The same field sets, bounds and enumerations drive request validation and
// discovery. Each detail contains standalone JSON Schema 2020-12 documents.
import { version as appVersion } from '../package.json'
import { columns } from './columns'
import { filters } from './filters'
import { curves, layerTypes, framing, entrances } from './effects'
import { transitions } from './motion'

export const notes = [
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
export const bounds = {
  x: [0, 1280],
  y: [0, 720],
  cameraWidth: [64, 1280],
  width: [1, 50],
  points: [2, 4096],
  duration: [0.01, 86400],
  opacity: [0, 1],
  rotation: [-180, 180],
  text: 16000,
  imageTitle: 256,
  previewEdge: 1280,
  history: 60,
} as const
export const defaults = { color: '#205998', width: 4, curve: 'smooth' } as const
type Schema = Record<string, unknown>
type Properties = Record<string, Schema>
const string = { type: 'string' },
  boolean = { type: 'boolean' },
  numeric = { type: 'number' }
const integer = (minimum: number, unit?: string) => ({ type: 'integer', minimum, unit })
const measure = ([minimum, maximum]: readonly [number, number], unit?: string) => ({
  type: 'number',
  minimum,
  maximum,
  unit,
})
const choice = (values: readonly string[]) => ({ type: 'string', enum: values })
const object = (properties: Properties, required: string[] = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const list = (items: Schema) => ({ type: 'array', items })
const tuple = (...prefixItems: Schema[]) => ({
  type: 'array',
  prefixItems,
  minItems: prefixItems.length,
  maxItems: prefixItems.length,
})
const either = (a: string, b: string) => [{ required: [a] }, { required: [b] }]
const id = { ...string, description: 'Stable scene ID from status.scenes' }
const galleryId = { ...string, description: 'Existing ID from status.gallery' }
const revision = {
  ...string,
  description:
    'Exact revision from the reviewed state. Refresh after every success. Never retry a write blindly.',
}
const text = { ...string, maxLength: bounds.text, maxUtf16Units: bounds.text }
const point = tuple(measure(bounds.x, 'px'), measure(bounds.y, 'px'))
const camera = {
  ...tuple(...point.prefixItems, measure(bounds.cameraWidth, 'px')),
  description: '[left, top, width]. The entire 16:9 window must fit inside 1280 × 720.',
  constraints: ['left + width <= 1280', 'top + width * 9 / 16 <= 720'],
}
const style = {
  color: { ...string, pattern: '^#[0-9a-fA-F]{6}$', default: defaults.color },
  width: { ...measure(bounds.width, 'px'), default: defaults.width },
}
const segment = { a: point, b: point }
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
const layer = {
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
function changes(properties: Properties) {
  return { ...object(properties, []), minProperties: 1 }
}
export const boardChanges = changes({ ...tableFields, ...visual })
export const draftChanges = changes(visual)
const createChanges = changes({ ...tableFields, ...creation })
const mediaChanges = {
  ...changes({ ...tableFields, ...withMedia }),
  description:
    'Omit for gallery only. Supply to append and select a scene using this new picture in one undo step.',
}

const time = integer(0, 'µs'),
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
const modes = choice(['read', 'write'])
const fields = {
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
const required = Object.keys(fields).filter((k) => k !== 'draft' && k !== 'selected')
const status = object(fields, required)
const affected = object({ ...fields, affected: id }, [...required, 'affected'])
const imported = {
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
const scene = object({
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
const picture = object({
  revision,
  mime: { const: 'image/jpeg' },
  width: edge,
  height: edge,
  data: { ...string, contentEncoding: 'base64' },
})
const mediaInput = object(
  {
    title: { ...string, pattern: '\\S', maxLength: bounds.imageTitle, maxUtf16Units: bounds.imageTitle },
    mime: choice(['image/png', 'image/jpeg', 'image/webp']),
    data: {
      ...string,
      contentEncoding: 'base64',
      description:
        'Raw file in standard base64, matching MIME. See transport.imageLimits. No data URL, path or URL.',
    },
    changes: mediaChanges,
  },
  ['title', 'mime', 'data'],
)
const capture = {
  ...object(
    {
      sourceId: { ...string, description: 'ID from status.videos, explicitly shared by user' },
      frame: { ...frame, maximumFrom: 'source.frames' },
      timeUs: {
        ...time,
        minimumFrom: 'source.firstUs',
        maximumFrom: 'source.lastUs',
        description: 'Last frame starting at or before this time.',
      },
      changes: mediaChanges,
    },
    ['sourceId'],
  ),
  oneOf: either('frame', 'timeUs'),
}
const reference = { ...object({ id, galleryId }, []), oneOf: either('id', 'galleryId') }
const errors = {
  invalid_json: 400,
  no_audio: 409,
  no_image: 409,
  export_failed: 409,
  playback_failed: 409,
  invalid: 400,
  invalid_image: 400,
  out_of_range: 400,
  forbidden: 403,
  read_only: 403,
  not_found: 404,
  body_limit: 413,
  expected_json: 415,
  stale: 409,
  busy: 409,
  preview: 409,
  draft_open: 409,
  external_change: 409,
  unchanged: 409,
  protected_draft: 409,
  no_history: 409,
  locked: 409,
  linked: 409,
  video_not_shared: 409,
  already_captured: 409,
  video_unavailable: 409,
  check_state: [409, 503],
  unavailable: [409, 503],
}
const catalogue = object({
  version: { const: 1 },
  appVersion: string,
  mode: modes,
  view: choice(['table', 'draft', 'preview']),
  transport: object({
    method: { const: 'POST' },
    contentType: { const: 'application/json' },
    authentication: { const: 'Bearer' },
    schema: string,
    maxHistory: integer(1),
    errors: string,
    maxJsonBytes: integer(1, 'bytes'),
    imageLimits: object(
      Object.fromEntries(
        [
          'maxBodyBytes',
          'maxMetadataBytes',
          'maxFileBytes',
          'maxWidth',
          'maxHeight',
          'maxPixels',
          'maxDecoderAllocationBytes',
        ].map((k) => [k, integer(1)]),
      ),
    ),
  }),
  errors: { type: 'object', additionalProperties: { oneOf: [integer(400), list(integer(400))] } },
  availability: string,
  operations: {
    type: 'object',
    additionalProperties: {
      type: 'object',
      properties: {
        purpose: string,
        access: modes,
        endpoint: string,
        requiresRevision: boolean,
        contexts: list(string),
        available: boolean,
        blockedBy: list(string),
        errors: list(string),
        request: { type: 'object' },
        response: { type: 'object' },
      },
      required: [
        'purpose',
        'access',
        'endpoint',
        'requiresRevision',
        'contexts',
        'available',
        'blockedBy',
        'errors',
      ],
    },
  },
})

type View = 'table' | 'draft' | 'preview'
const anyView: View[] = ['table', 'draft', 'preview']
const work: View[] = ['table', 'draft']
const table: View[] = ['table']
const target = object({ id })
const none = object({})
type Failure = keyof typeof errors
function operation(
  purpose: string,
  contexts: View[],
  input: ReturnType<typeof object> & { oneOf?: unknown },
  response: Schema = status,
  failures: Failure[] = [],
  access: 'read' | 'write' = 'write',
) {
  return { purpose, contexts, input, response, failures, access }
}
const confirm = {
  const: true,
  description:
    'Only after the user explicitly approves this destructive action for the reviewed revision.',
}
const sec = { ...numeric, minimum: 0, unit: 'seconds' }
const positions = {
  ...list(sec),
  maxItems: 4096,
  description:
    'Absolute timeline seconds. Rounded to hundredths and sorted. Duplicate positions collapse.',
}
const timingFields = {
  from: measure([0, 1], 'fraction'),
  to: measure([0, 1], 'fraction'),
  curve: choice(curves),
  reverse: boolean,
  magnification: measure([1, 12]),
}
const look = { opacity: layer.opacity, rotation: layer.rotation, mirrorX: boolean, mirrorY: boolean }
const patchFields = (p: Properties) => ({ ...object(p, []), minProperties: 1 })
const clearable = (v: Schema) => ({ oneOf: [v, { type: 'null' }] })
const cropRect = object({
  x: measure([-999999, 0]),
  y: measure([-999999, 0]),
  w: measure([1, 1e6]),
  h: measure([1, 1e6]),
})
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
const artCommand = {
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
const extraResult = (props: Properties, requiredKeys: string[] = Object.keys(props)) =>
  object({ ...fields, ...props }, [...required, ...requiredKeys])
const playbackFields = { position: sec, length: sec, playing: boolean }
const beatConfig = {
  bpm: measure([30, 300], 'BPM'),
  every: { type: 'integer', enum: [1, 2, 4, 8], default: 4 },
  anchor: sec,
  nearCuts: boolean,
}
const projectResult = object({
  revision,
  offset: sec,
  columns: list(choice(columns)),
  total: sec,
  timeline: list(object({ id, start: sec, end: sec })),
  markers: list(sec),
  audioSeconds: sec,
  ...playbackFields,
  trackLoaded: boolean,
  annotated: boolean,
  ribbon: boolean,
  strips: boolean,
  language: choice(['de', 'en', 'fr', 'ja']),
  layers: list(object({ id, order: list(clearable(string)), ownerIds: list(clearable(string)) })),
  cuts: list(
    object({
      startUs: time,
      durationUs: time,
      headUs: time,
      tailUs: time,
      clips: list(object({ role: string, frame, timeUs: time, offsetUs: time })),
    }),
  ),
})
const jobs = choice([
  'new',
  'open',
  'audio',
  'clips',
  'originals',
  'settings',
  'help',
  'rhythm',
  'gallery',
])
const dispatchTable = {
  discard: operation(
    'Discard only an API-owned draft with status.canSave. Requires explicit approval. Closes the editor and clears draft history. This cannot be undone.',
    ['draft'],
    object({ id, confirm }),
    status,
    ['protected_draft', 'draft_open', 'not_found'],
  ),
  composition: operation(
    'Render the requested scene including projected layers and pen strokes as a JPEG. Optional annotated includes direction guides. Uses current draft when open. Static storyboard, no original video, no screen capture.',
    anyView,
    object({ id, annotated: boolean }, ['id']),
    picture,
    ['stale', 'not_found'],
    'read',
  ),
  inspect: operation(
    'Read timing, selected columns, music, markers, effective front-to-back layer IDs with owners (null for base), preview and clean clip plan. Saved table only.',
    anyView,
    none,
    projectResult,
    [],
    'read',
  ),
  beats: operation(
    'Analyse the loaded track without changing markers. Omit bpm for estimation. nearCuts keeps only candidates within 0.5 s of a cut. Excludes existing markers ±0.01 s.',
    anyView,
    object(beatConfig, []),
    object({ revision, estimatedBpm: numeric, bpm: numeric, proposals: list(sec) }),
    ['no_audio'],
    'read',
  ),
  project: operation(
    'Change saved title, lead-in or visible columns. Column order follows the application.',
    table,
    object({
      settings: patchFields({
        title: text,
        offset: { ...sec, maximum: 86400, multipleOf: 0.01 },
        columns: { ...list(choice(columns)), uniqueItems: true, maxItems: columns.length },
      }),
    }),
    status,
    ['unchanged'],
  ),
  duplicate: operation(
    'Insert a copy after the source. Regenerate local object and layer order IDs.',
    table,
    target,
    affected,
    ['not_found'],
  ),
  delete: operation(
    'Delete one scene and its dependent image links. Shorten spans. Review inspect and ask first. Undo is available.',
    table,
    object({ id, confirm }),
    status,
    ['not_found', 'locked'],
  ),
  set_start: operation(
    'Move a scene start by adjusting the previous duration or lead-in. Delta must be 0.01–86400 s, first start may be 0.',
    table,
    object({ id, start: { ...sec, multipleOf: 0.01 } }),
    status,
    ['not_found', 'unchanged'],
  ),
  split: operation(
    'Split at absolute times strictly between project offset and timeline total, preserving duration and media offsets. Text for dialogue and lyrics stays on the first piece.',
    table,
    object({ times: { ...positions, minItems: 1 } }),
    status,
    ['unchanged'],
  ),
  gallery: operation(
    'Rename or remove a card. Removing preserves images and source metadata used by scenes.',
    table,
    object({ galleryId, action: { oneOf: [object({ rename: text }), object({ remove: confirm })] } }),
    status,
    ['not_found', 'unchanged'],
  ),
  collect: operation(
    'Render the selected scene by ID into a new gallery card. annotated includes direction marks.',
    table,
    object({ id, title: text, annotated: boolean }, ['id']),
    extraResult({ galleryId }),
    ['not_found'],
  ),
  art: operation(
    'Apply a visual action to a scene or the current draft. Returns the resulting scene ID. Inspect scene.marks for generated IDs.',
    work,
    object({ id, action: artCommand }),
    affected,
    ['not_found', 'draft_open', 'locked', 'unchanged', 'no_image'],
  ),
  order: operation(
    'Move a visible level to position 1 (front) through inspect.layers.order.length. null selects the base picture. Changes one scene.',
    table,
    object({ id, markId: clearable(string), position: integer(1) }),
    status,
    ['not_found', 'locked', 'unchanged'],
  ),
  span: operation(
    'Extend, move or shorten a strip across consecutive scenes. id identifies a row containing the level. null selects the base. firstId and lastId are inclusive.',
    table,
    object({ id, markId: clearable(string), firstId: id, lastId: id }),
    status,
    ['not_found', 'locked', 'unchanged'],
  ),
  rhythm: operation(
    'Replace or merge markers strictly inside audio duration. At most 4096 resulting marks. split or align uses current markers. generate replaces scenes with empty timed rows. remove_audio detaches the track. Ask before replacing or removing.',
    table,
    object({
      action: {
        oneOf: [
          object({ kind: { const: 'replace' }, times: positions, confirm }),
          object({ kind: { const: 'merge' }, times: positions }),
          object({ kind: choice(['align', 'split']) }),
          object({ kind: choice(['generate', 'remove_audio']), confirm }),
        ],
      },
    }),
    status,
    ['no_audio', 'unchanged'],
  ),
  playback: operation(
    'Seek, pause, play, or step by scene in table or preview. Times within inspect.length. until ends an audition. An active original-video picker stays under user control.',
    ['table', 'preview'],
    object({
      action: {
        oneOf: [
          object({ kind: choice(['pause', 'previous', 'next', 'rewind']) }),
          object({ kind: { const: 'seek' }, position: sec }),
          object({ kind: { const: 'play' }, position: sec, until: sec }, ['kind']),
        ],
      },
    }),
    extraResult(playbackFields),
    ['draft_open', 'playback_failed'],
  ),
  frame_preview: operation(
    'Decode one JPEG from the explicitly shared video without saving. Same frame/time rules as capture. Requires Edit and a shared title.',
    table,
    {
      ...object(
        {
          sourceId: capture.properties.sourceId,
          frame: capture.properties.frame,
          timeUs: capture.properties.timeUs,
        },
        ['sourceId'],
      ),
      oneOf: either('frame', 'timeUs'),
    },
    object({
      revision,
      frame,
      timeUs: time,
      mime: { const: 'image/jpeg' },
      data: { ...string, contentEncoding: 'base64' },
    }),
    ['video_not_shared', 'video_unavailable', 'out_of_range', 'not_found'],
  ),
  export: operation(
    'Create a fresh file under KI-Exporte in the current workspace. project includes all project assets. pdf and png take annotated. png requires scene id. clips writes a cut list and ProRes only for the explicitly shared source. No custom path.',
    table,
    object({
      output: {
        oneOf: [
          object({ format: choice(['project', 'clips']) }),
          object({ format: { const: 'pdf' }, annotated: boolean }, ['format']),
          object({ format: { const: 'png' }, id, annotated: boolean }, ['format', 'id']),
        ],
      },
    }),
    extraResult(
      {
        artifact: string,
        written: integer(0),
        missing: integer(0),
        failed: integer(0),
        short: integer(0),
      },
      ['artifact'],
    ),
    ['export_failed', 'video_not_shared', 'not_found'],
  ),
  request_user: operation(
    'Offer a desktop action for the user to approve within 60 seconds. pending reports an offer only. rhythm needs loaded audio. No automatic dialog or permission changes. new/open require user confirmation and revoke API on board replacement. audio uses a user-selected file. clips uses manual destinations and source selection. originals is preview only. Close user panels before further writes.',
    ['table', 'preview'],
    object({ action: jobs }),
    extraResult({ pending: jobs }),
    ['draft_open', 'no_audio'],
  ),
  display: operation(
    'Set temporary table annotation, ribbon or image strip visibility. Does not change saved preferences.',
    table,
    object({ settings: patchFields({ annotated: boolean, ribbon: boolean, strips: boolean }) }),
  ),
}
export type Extra = keyof typeof dispatchTable
export function isExtra(op: string): op is Extra {
  return Object.hasOwn(dispatchTable, op)
}

const operations = {
  ...dispatchTable,
  status: operation(
    'Read live project summary, selection, grants, revision and history flags. Video chapters list the 1-based first frame at or after each chapter timestamp.',
    anyView,
    none,
    status,
    [],
    'read',
  ),
  describe: operation(
    'List all API operations. Supply operation for its request and response schemas.',
    anyView,
    object({ operation: string }, []),
    catalogue,
    ['not_found'],
    'read',
  ),
  scene: operation(
    'Inspect one scene, including its draft if open. The projection is not a writable document.',
    anyView,
    target,
    scene,
    ['not_found'],
    'read',
  ),
  reference: operation(
    'Read a JPEG preview of a scene background or gallery asset without crop, effects or marks. Hidden areas can be visible.',
    anyView,
    reference,
    picture,
    ['stale', 'not_found'],
    'read',
  ),
  select: operation('Select and reveal an existing scene in the table.', table, target, status, [
    'not_found',
  ]),
  open: operation(
    'Open a scene draft under API control. Starts a new history scope.',
    table,
    target,
    status,
    ['not_found'],
  ),
  create: operation(
    'Append, select and autosave a new scene.',
    table,
    object({ changes: createChanges }),
    affected,
    ['not_found'],
  ),
  edit: operation(
    'Patch a table scene and autosave, or edit only visual fields of the current draft. Draft changes remain pending.',
    work,
    object({ id, changes: boardChanges }),
    affected,
    ['not_found', 'draft_open', 'unchanged', 'locked', 'linked'],
  ),
  move: operation(
    'Move and select a scene at its final one-based position.',
    table,
    object({ id, position: { ...integer(1), maximumFrom: 'status.scenes.length' } }),
    status,
    ['not_found', 'unchanged'],
  ),
  preview: operation(
    'Preview from a table scene or the current draft. Use its own ID for the draft.',
    work,
    target,
    status,
    ['not_found', 'draft_open'],
  ),
  stop: operation('End active preview. Does not revoke API access.', ['preview'], none),
  save: operation(
    'Apply and close the current API-owned draft by ID. Requires status.canSave.',
    ['draft'],
    target,
    status,
    ['protected_draft', 'draft_open', 'not_found'],
  ),
  undo: operation(
    'Undo the last uninterrupted API edit in this scope. Requires canUndo.',
    work,
    none,
    status,
    ['no_history'],
  ),
  redo: operation('Redo the last undone API edit in this scope. Requires canRedo.', work, none, status, [
    'no_history',
  ]),
  import_image: operation(
    'Add a new image to the gallery. Optional changes append and select a new scene.',
    table,
    mediaInput,
    imported,
    ['invalid_image', 'not_found'],
  ),
  capture: operation(
    'Capture a frame of the shared video with source metadata. Optional changes append and select a new scene.',
    table,
    capture,
    imported,
    ['video_not_shared', 'video_unavailable', 'already_captured', 'out_of_range', 'not_found'],
  ),
}
export type Operation = keyof typeof operations
const names = Object.keys(operations) as Operation[]
export function knownOperation(value: unknown): value is Operation {
  return typeof value === 'string' && Object.hasOwn(operations, value)
}
function request(op: Operation, draft = false) {
  const { input, access } = operations[op]
  const common: Properties = { op: { const: op } }
  if (access === 'write' || op === 'reference' || op === 'composition') common.revision = revision
  const properties: Properties = { ...common, ...input.properties }
  if (op === 'describe') properties.operation = choice(names)
  if (op === 'edit' && draft) properties.changes = draftChanges
  return { ...object(properties, [...Object.keys(common), ...input.required]), oneOf: input.oneOf }
}

export function requestKeys(op: Operation) {
  return request(op).properties
}
export type Context = {
  mode: 'read' | 'write'
  view: View
  busy: boolean
  editorBusy: boolean
  hasVideo: boolean
  hasTrack: boolean
  hasGallery: boolean
  audioReady: boolean
  playing: boolean
  hasReference: boolean
  canSave: boolean
  canUndo: boolean
  canRedo: boolean
  hasScenes: boolean
  canMove: boolean
}
function blockers(op: Operation, c: Context) {
  const { access, contexts } = operations[op]
  const reasons = []
  if (access === 'write') {
    if (c.mode !== 'write') reasons.push('read_only')
    if (c.busy || c.editorBusy || (c.playing && c.view === 'table' && op !== 'playback'))
      reasons.push('busy')
    if (!contexts.includes(c.view))
      reasons.push(
        c.view === 'preview' || op === 'stop'
          ? 'preview'
          : op === 'save' || op === 'discard'
            ? 'protected_draft'
            : 'draft_open',
      )
    if ((op === 'capture' || op === 'frame_preview') && !c.hasVideo) reasons.push('video_not_shared')
    if ((op === 'save' || op === 'discard') && !c.canSave) reasons.push('protected_draft')
    if ((op === 'undo' && !c.canUndo) || (op === 'redo' && !c.canRedo)) reasons.push('no_history')
    if (op === 'move' && !c.canMove) reasons.push('need_two_scenes')
  } else if ((op === 'scene' || op === 'reference' || op === 'composition') && c.editorBusy)
    reasons.push('busy')
  if ((op === 'beats' || op === 'rhythm') && !c.hasTrack) reasons.push('no_audio')
  if (op === 'beats' && c.hasTrack && !c.audioReady) reasons.push('no_audio')
  if (op === 'gallery' && !c.hasGallery) reasons.push('no_gallery')
  if (op === 'reference' && !c.hasReference) reasons.push('no_image')
  if (!c.hasScenes && Object.hasOwn(operations[op].input.properties, 'id') && op !== 'reference')
    reasons.push('no_scenes')
  return [...new Set(reasons)]
}
export function describeApi(context: Context, detail?: Operation) {
  const entries = (detail ? [detail] : names).map((op) => {
    const { purpose, access, contexts, failures, response } = operations[op]
    const blockedBy = blockers(op, context)
    const write = access === 'write'
    const relevant: Failure[] = [
      'forbidden',
      'busy',
      'invalid',
      'invalid_json',
      'expected_json',
      'body_limit',
      'check_state',
      'unavailable',
      ...failures,
    ]
    if (write) relevant.push('read_only', 'stale', 'preview', 'external_change')
    if (contexts === table) relevant.push('draft_open')
    return [
      op,
      {
        purpose,
        access,
        contexts,
        endpoint: op === 'import_image' ? '/v1/images' : '/v1',
        requiresRevision: write || op === 'reference' || op === 'composition',
        available: !blockedBy.length,
        blockedBy,
        errors: [...new Set(relevant)],
        ...(detail
          ? {
              request: request(op),
              response,
              ...(op === 'edit'
                ? {
                    draftRequest: request(op, true),
                    description: 'When a draft is open use draftRequest and its scene ID.',
                  }
                : {}),
            }
          : {}),
      },
    ]
  })
  // Only booleans and controlled names enter this description. Never include a
  // project title, revision, identifiers, media, native sessions or paths.
  return {
    version: 1,
    appVersion,
    mode: context.mode,
    view: context.view,
    availability:
      'A snapshot of known preconditions only. Targets, file conflicts, revision and values are checked at execution.',
    transport: {
      method: 'POST',
      contentType: 'application/json',
      authentication: 'Bearer',
      schema: 'https://json-schema.org/draft/2020-12/schema',
      maxHistory: bounds.history,
      errors:
        'JSON error code in error. Stop writes on conflict, timeout or unknown outcome. Recheck status before continuing.',
    },
    errors,
    operations: Object.fromEntries(entries),
  }
}

// Validate the closed JSON Schema subset used by the extra actions. Semantic
// checks (IDs, geometry, media state and permissions) still run in the app.
function accepts(rule: Schema, value: unknown): boolean {
  if (rule.oneOf && (rule.oneOf as Schema[]).filter((r) => accepts(r, value)).length !== 1) return false
  if ('const' in rule && rule.const !== value) return false
  if (rule.enum && !(rule.enum as unknown[]).includes(value)) return false
  if (!rule.type && rule.required)
    return (
      !!value &&
      typeof value === 'object' &&
      (rule.required as string[]).every((k) => Object.hasOwn(value, k))
    )
  if (!rule.type) return true
  if (rule.type === 'null') return value === null
  if (rule.type === 'array') {
    if (
      !Array.isArray(value) ||
      value.length < Number(rule.minItems) ||
      value.length > Number(rule.maxItems)
    )
      return false
    if (rule.uniqueItems && new Set(value).size !== value.length) return false
    return value.every((v, i) =>
      accepts((rule.prefixItems as Schema[] | undefined)?.[i] ?? (rule.items as Schema), v),
    )
  }
  if (rule.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const props = rule.properties as Properties
    if (Object.keys(value).length < Number(rule.minProperties)) return false
    if (!(rule.required as string[]).every((k) => Object.hasOwn(value, k))) return false
    return Object.entries(value).every(([k, v]) => Object.hasOwn(props, k) && accepts(props[k], v))
  }
  if (rule.type === 'number' || rule.type === 'integer') {
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      (rule.type === 'number' || Number.isSafeInteger(value)) &&
      !(value < Number(rule.minimum) || value > Number(rule.maximum)) &&
      (!rule.multipleOf || Math.round(value * 100) / 100 === value)
    )
  }
  if (rule.type === 'string')
    return (
      typeof value === 'string' &&
      !(value.length > Number(rule.maxLength)) &&
      (!rule.pattern || new RegExp(String(rule.pattern)).test(value))
    )
  return rule.type === 'boolean' && typeof value === 'boolean'
}
export function acceptsExtra(op: Extra, q: unknown) {
  return accepts(request(op), q)
}
