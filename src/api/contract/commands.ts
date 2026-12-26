import { columns } from '@/project/columns'
import {
  string,
  boolean,
  numeric,
  integer,
  choice,
  object,
  list,
  either,
  id,
  galleryId,
  revision,
  text,
} from './schema/fields'
import { time, frame, status, affected, picture } from './schema/results'
import { capture } from './catalogue'
import { anyView, work, table, target, none, operation } from './operation'
import { confirm, sec, positions } from './schema/options'
import { patchFields, clearable, artCommand } from './schema/artSchema'
import { extraResult, playbackFields, beatConfig, projectResult, jobs } from './schema/workSchema'

export const dispatchTable = {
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

/**
 * Test membership in the extended command table.
 * @param op - Operation name.
 * @returns Whether the command has a work handler.
 */
export function isExtra(op: string): op is Extra {
  return Object.hasOwn(dispatchTable, op)
}
