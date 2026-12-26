import { compose } from '@/project/timeline/spans'
import { clone, empty, type Board, type Scene } from '@/project/model'
import { parse } from '@/project/parse'
import { sceneImages } from '@/project/artwork'

export type Draft = { scene: Scene; linked: Record<number, Scene> }
export type History = { undo: boolean; redo: boolean }
export type Action = 'undo' | 'redo' | 'save' | 'discard'
export type Request = { rev: number; id: string } & (
  | { action: 'edit'; draft: Draft }
  | { action: Action }
  | { action: 'import'; url: string; title: string }
)
export type Receipt = { action: 'received'; receipt: string }
export type Update = {
  receipt?: string
  rev: number
  session: number
  history?: History
  draft?: Draft
  board?: Board
  ack?: string
  rejected?: string
  imported?: string
  warning?: string
}

// Only the drawing fields are writable. In particular a linked owner is not
// permission to replace a different scene or change its timing or notes.
const fields = [
  'marks',
  'image',
  'crop',
  'filter',
  'look',
  'videoOffset',
  'cameraCue',
  'transition',
  'transitionDuration',
  'layerOrder',
] as const
// Omit notes, lyrics and paths to original video files from the LAN view.
/**
 * Strip private metadata from a scene.
 * @param scene - Target scene.
 * @returns The shareable drawing data.
 */
export function visual(scene: Scene) {
  const { id, title, duration } = scene
  const result = { ...empty(), id, title, duration }
  for (const key of fields) if (Object.hasOwn(scene, key)) Object.assign(result, { [key]: scene[key] })
  return result
}
/**
 * Project the draft and linked owners for LAN use.
 * @param draft - Private draft.
 * @returns The sanitized draft.
 */
export function visualDraft(draft: Draft) {
  const linked = Object.fromEntries(Object.entries(draft.linked).map(([i, s]) => [i, visual(s)]))
  return { scene: visual(draft.scene), linked }
}
/**
 * Validate browser edits against the granted draft.
 * @param current - Current draft.
 * @param incoming - Browser proposal.
 * @param board - Current storyboard.
 * @returns The checked merged draft.
 */
export function checkEdit(current: Draft, incoming: Draft, board: Board) {
  const index = board.scenes.findIndex((s) => s.id === current.scene.id)
  const inherited = new Set(compose(board.scenes).strips[index].map((strip) => strip.mark?.id))
  /**
   * Copy permitted visual fields after verifying identity.
   * @param old - Original scene.
   * @param next - Proposed visual state.
   * @param linked - Whether the scene owns inherited layers.
   * @returns The merged scene.
   */
  function merge(old: Scene, next: Scene, linked = false) {
    if (next.id !== old.id) throw Error()
    const result = clone(old)
    for (const key of fields) {
      if (linked && key !== 'marks') continue
      if (Object.hasOwn(next, key)) Object.assign(result, { [key]: next[key] })
      else delete result[key]
    }
    if (linked) {
      if (
        old.marks.length !== result.marks.length ||
        old.marks.some((m, i) => {
          const replacement = result.marks[i]
          return (
            m.id !== replacement.id ||
            m.type !== replacement.type ||
            (!inherited.has(m.id) && JSON.stringify(m) !== JSON.stringify(replacement))
          )
        })
      )
        throw Error()
    }
    return result
  }
  const scene = merge(current.scene, incoming.scene)
  const linked = Object.fromEntries(
    Object.entries(current.linked).map(([i, s]) => [i, merge(s, incoming.linked[+i], true)]),
  )
  const rows = [scene, ...Object.values(linked)]
  const owners = new Set(rows.map((s) => s.id))
  const ids = new Set(
    board.scenes.filter((s) => !owners.has(s.id)).flatMap((s) => s.marks.map((m) => m.id)),
  )
  for (const s of rows)
    for (const m of s.marks) {
      if (!m.id || typeof m.id !== 'string' || m.id.length > 128 || ids.has(m.id)) throw Error()
      ids.add(m.id)
    }
  const checked = parse(JSON.stringify({ scenes: rows, title: '', offset: 0 }))
  const allowed = sceneImages({
    ...board,
    scenes: [...board.scenes, current.scene, ...Object.values(current.linked)],
  })
  for (const name of sceneImages(checked)) if (!allowed.has(name)) throw Error()
  return { scene, linked }
}
