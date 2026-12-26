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

export type Schema = Record<string, unknown>

export type Properties = Record<string, Schema>

export const string = { type: 'string' },
  boolean = { type: 'boolean' },
  numeric = { type: 'number' }

/**
 * Specify an integer field.
 * @param minimum - Lowest permitted value.
 * @param unit - Optional measurement unit.
 * @returns An integer schema.
 */
export const integer = (minimum: number, unit?: string) => ({ type: 'integer', minimum, unit })

/**
 * Specify a bounded measurement.
 * @param input - Inclusive lower and upper limits ([minimum, maximum]).
 * @param unit - Optional measurement unit.
 * @returns A numeric schema.
 */
export const measure = ([minimum, maximum]: readonly [number, number], unit?: string) => ({
  type: 'number',
  minimum,
  maximum,
  unit,
})

/**
 * Limit a field to known strings.
 * @param values - Accepted strings.
 * @returns An enumeration schema.
 */
export const choice = (values: readonly string[]) => ({ type: 'string', enum: values })

/**
 * Describe an object with no unknown fields.
 * @param properties - Field schemas keyed by name.
 * @param required - Mandatory field names.
 * @returns A closed object schema.
 */
export const object = (properties: Properties, required: string[] = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})

/**
 * Describe a homogeneous collection.
 * @param items - Schema shared by all entries.
 * @returns An array schema.
 */
export const list = (items: Schema) => ({ type: 'array', items })

/**
 * Describe a fixed-length sequence.
 * @param prefixItems - Schemas in index order.
 * @returns A positional array schema.
 */
export const tuple = (...prefixItems: Schema[]) => ({
  type: 'array',
  prefixItems,
  minItems: prefixItems.length,
  maxItems: prefixItems.length,
})

/**
 * Require one of two named fields.
 * @param a - First field name.
 * @param b - Second field name.
 * @returns Alternative field requirements.
 */
export const either = (a: string, b: string) => [{ required: [a] }, { required: [b] }]

export const id = { ...string, description: 'Stable scene ID from status.scenes' }

export const galleryId = { ...string, description: 'Existing ID from status.gallery' }

export const revision = {
  ...string,
  description:
    'Exact revision from the reviewed state. Refresh after every success. Never retry a write blindly.',
}

export const text = { ...string, maxLength: bounds.text, maxUtf16Units: bounds.text }

export const point = tuple(measure(bounds.x, 'px'), measure(bounds.y, 'px'))

export const camera = {
  ...tuple(...point.prefixItems, measure(bounds.cameraWidth, 'px')),
  description: '[left, top, width]. The entire 16:9 window must fit inside 1280 × 720.',
  constraints: ['left + width <= 1280', 'top + width * 9 / 16 <= 720'],
}

export const style = {
  color: { ...string, pattern: '^#[0-9a-fA-F]{6}$', default: defaults.color },
  width: { ...measure(bounds.width, 'px'), default: defaults.width },
}
