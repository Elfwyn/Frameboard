import { type Schema, object, id } from './schema/fields'
import { status } from './schema/results'
import { errors } from './catalogue'

export type View = 'table' | 'draft' | 'preview'

export const anyView: View[] = ['table', 'draft', 'preview']

export const work: View[] = ['table', 'draft']

export const table: View[] = ['table']

export const target = object({ id })

export const none = object({})

export type Failure = keyof typeof errors

/**
 * Describe one callable API operation.
 * @param purpose - Human-readable purpose.
 * @param contexts - Permitted views.
 * @param input - Request schema.
 * @param response - Response schema.
 * @param failures - Possible errors.
 * @param access - Required permission.
 * @returns The operation descriptor.
 */
export function operation(
  purpose: string,
  contexts: View[],
  input: ReturnType<typeof object> & { oneOf?: unknown },
  response: Schema = status,
  failures: Failure[] = [],
  access: 'read' | 'write' = 'write',
) {
  return { purpose, contexts, input, response, failures, access }
}
