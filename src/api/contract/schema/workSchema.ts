import { columns } from '@/project/columns'
import { type Properties, string, boolean, measure, choice, object, list, id, revision } from './fields'
import { time, frame, fields, required } from './results'
import { sec } from './options'
import { clearable } from './artSchema'

/**
 * Extend the status response with operation data.
 * @param props - Additional response field schemas.
 * @param requiredKeys - Additional mandatory keys.
 * @returns The combined response schema.
 */
export const extraResult = (props: Properties, requiredKeys: string[] = Object.keys(props)) =>
  object({ ...fields, ...props }, [...required, ...requiredKeys])

export const playbackFields = { position: sec, length: sec, playing: boolean }

export const beatConfig = {
  bpm: measure([30, 300], 'BPM'),
  every: { type: 'integer', enum: [1, 2, 4, 8], default: 4 },
  anchor: sec,
  nearCuts: boolean,
}

export const projectResult = object({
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

export const jobs = choice([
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
