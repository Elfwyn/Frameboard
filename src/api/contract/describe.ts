import { version as appVersion } from '../../../package.json'
import { bounds, type Schema, type Properties } from './schema/fields'
import { errors } from './catalogue'
import { type View, table, type Failure } from './operation'
import { type Extra } from './commands'
import { operations, type Operation, names, request } from './operations'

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

/**
 * Determine why an operation cannot run.
 * @param op - Operation name.
 * @param c - Current view and permissions.
 * @returns Applicable availability restrictions.
 */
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

/**
 * Build a catalogue customized for the active workspace.
 * @param context - Current view and grants.
 * @param detail - Optional operation to describe.
 * @returns Operation metadata and availability.
 */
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
/**
 * Test a value against the supported schema rules.
 * @param rule - Schema to evaluate.
 * @param value - Candidate value.
 * @returns Whether the value conforms.
 */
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

/**
 * Validate extended command arguments.
 * @param op - Operation name.
 * @param q - Validated request fields.
 * @returns Whether the payload matches its schema.
 */
export function acceptsExtra(op: Extra, q: unknown) {
  return accepts(request(op), q)
}
