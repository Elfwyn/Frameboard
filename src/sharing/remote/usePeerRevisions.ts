import { tr } from '@/app/i18n'
import { clone } from '@/project/model'
import { images, prepareFilter, mediaRoot } from '@/project/storage/images'
import { sceneImages } from '@/project/artwork'
import { uuid } from '@/project/identity'
import { type Update } from '../sharedDraft'
import type { usePeerQueue } from './usePeerQueue'
/**
 * Reconcile host snapshots with unacknowledged edits.
 * @param dependencies - Connection state, local draft, pending edits and editor reference.
 * @returns Revision and conflict handlers.
 */
export function usePeerRevisions(dependencies: ReturnType<typeof usePeerQueue>) {
  const {
    session,
    connection,
    preview,
    draft,
    board,
    permissions,
    editor,
    generation,
    linked,
    queue,
    locked,
    pending,
    conflict,
    flush,
    online,
    warning,
    conflictDetected,
  } = dependencies
  /**
   * Load a host snapshot into the browser editor.
   * @param state - Host update.
   * @param reset - Whether to recreate the editor.
   * @returns Nothing.
   */
  function adopt(state: Update, reset = false) {
    const fresh = reset || session.value !== state.session
    connection.rev = state.rev
    session.value = state.session
    if (!state.board || !state.draft || !state.history) {
      preview.value = undefined
      draft.value = undefined
      board.value = { title: '', scenes: [], offset: 0 }
      return
    }
    board.value = state.board
    permissions.value = state.history
    const value = clone(state.draft)
    if (fresh || !editor.value) {
      preview.value = undefined
      generation.value++
      draft.value = value.scene
      linked.value = value.linked
    } else editor.value.accept(value)
  }
  /**
   * Resolve a conflict using the selected version.
   * @param useBrowser - Whether to resubmit the browser draft.
   * @returns Nothing.
   */
  function resolve(useBrowser: boolean) {
    if (!connection.latest) return
    const value = editor.value?.snapshot()
    queue.length = 0
    connection.sent = false
    locked.value = pending.value = conflict.value = false
    if (useBrowser && value && session.value === connection.latest.session && connection.latest.draft) {
      connection.rev = connection.latest.rev
      queue.push({ id: uuid(), action: 'edit', draft: value, rev: connection.rev })
      flush()
    } else adopt(connection.latest, true)
  }
  /**
   * Process a desktop revision or request acknowledgement.
   * @param state - Host update.
   * @returns Nothing.
   */
  function update(state: Update) {
    state.board = connection.context
    connection.latest = state
    online.value = true
    warning.value = state.warning || ''
    const { board: b, draft: d } = state
    if (b && d) {
      const scenes = [...b.scenes, d.scene, ...Object.values(d.linked)]
      for (const name of sceneImages({ ...b, scenes })) images[name] = mediaRoot + 'image/' + name
      for (const s of scenes)
        if (s.filter) void prepareFilter(s.image, s.filter).catch(() => (warning.value = tr('badImage')))
    }
    if (conflict.value) return
    const head = queue[0]
    if (head && state.rejected === head.id) {
      conflictDetected()
      return
    }
    if (head && state.ack === head.id) {
      queue.shift()
      connection.sent = false
      connection.rev = state.rev
      if (head.action === 'edit' || head.action === 'import') {
        if (b) board.value = b
        if (state.history) permissions.value = state.history
        if (state.imported) {
          connection.upload?.resolve(state.imported)
          connection.upload = undefined
        }
      } else adopt(state)
      flush()
      return
    }
    if (connection.rev === state.rev) {
      if (b) board.value = b
      flush()
      return
    }
    if (head || editor.value?.busy()) {
      conflictDetected()
      return
    }
    adopt(state)
  }
  return { update, resolve }
}
