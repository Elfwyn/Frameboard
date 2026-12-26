import {
  bounds,
  string,
  boolean,
  integer,
  choice,
  object,
  list,
  either,
  id,
  galleryId,
} from './schema/fields'
import { mediaChanges } from './schema/sceneChanges'
import { time, frame, modes } from './schema/results'

export const mediaInput = object(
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

export const capture = {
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

export const reference = { ...object({ id, galleryId }, []), oneOf: either('id', 'galleryId') }

export const errors = {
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

export const catalogue = object({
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
