import { type Properties, string, integer, choice, object, id, revision } from './schema/fields'
import { boardChanges, draftChanges, createChanges } from './schema/sceneChanges'
import { status, affected, imported, scene, picture } from './schema/results'
import { mediaInput, capture, reference, catalogue } from './catalogue'
import { anyView, work, table, target, none, operation } from './operation'
import { dispatchTable } from './commands'

export const operations = {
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

export const names = Object.keys(operations) as Operation[]

/**
 * Check whether the catalogue defines a command.
 * @param value - Candidate value.
 * @returns Whether the value is a known operation name.
 */
export function knownOperation(value: unknown): value is Operation {
  return typeof value === 'string' && Object.hasOwn(operations, value)
}

/**
 * Build the schema for a command in the current view.
 * @param op - Operation name.
 * @param draft - Whether a draft is open.
 * @returns The request schema.
 */
export function request(op: Operation, draft = false) {
  const { input, access } = operations[op]
  const common: Properties = { op: { const: op } }
  if (access === 'write' || op === 'reference' || op === 'composition') common.revision = revision
  const properties: Properties = { ...common, ...input.properties }
  if (op === 'describe') properties.operation = choice(names)
  if (op === 'edit' && draft) properties.changes = draftChanges
  return { ...object(properties, [...Object.keys(common), ...input.required]), oneOf: input.oneOf }
}

/**
 * Collect fields allowed in an incoming operation.
 * @param op - Operation name.
 * @returns The accepted property map.
 */
export function requestKeys(op: Operation) {
  return request(op).properties
}
