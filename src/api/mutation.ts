import { boardEdit } from './handlers/boardEdit'
import { updateCurrent } from '@/project/boardActions'
import { nextTick } from 'vue'
import { check, patch, type Args } from './handlers/edits'
import { empty, type Board, type Scene } from '@/project/model'
import { uuid } from '@/project/identity'
import { prepareMedia } from './handlers/media'
import { bounds } from './contract/schema/fields'
import type { Workspace, ApiSession } from './session'

type Mutation = {
  app: Workspace
  state: ApiSession
  q: Args
  grant: number
  media?: Awaited<ReturnType<typeof prepareMedia>>
  art?: Scene
  extra?: Awaited<ReturnType<typeof boardEdit>>
  editor: ReturnType<Workspace['editor']>
  draft?: import('@/sharing/sharedDraft').Draft
  index: number
  current: () => Scene
  status: () => object
  board: Board
}
/**
 * Commit a verified command and update API history.
 * @param input - Validated request, staged changes and workspace state.
 * @returns A promise resolving to the saved revision and affected identifiers.
 */
export async function applyMutation(input: Mutation) {
  const { app, state, q, grant, media, art, extra, editor, draft, index, current, status, board } = input
  const { op } = q,
    rows = board.scenes
  let affected: string | undefined
  let broadcast = false
  /**
   * Count a committed edit and discard the redo branch.
   * @returns Nothing.
   */
  function step() {
    state.past = Math.min(bounds.history, state.past + 1)
    state.future = 0
  }
  state.own = true
  try {
    switch (op) {
      case 'import_image':
      case 'capture': {
        check(media)
        app.checkpoint()
        board.gallery ??= []
        board.gallery.push(media.concept)
        if (media.scene) {
          rows.push(media.scene)
          affected = media.scene.id
          await nextTick()
          app.choose(affected)
        }
        step()
        break
      }
      case 'open':
      case 'select':
        check(!editor, 'draft_open')
        if (op === 'open') {
          app.open(current())
          state.ownedDraft = true
          state.past = state.future = 0
        } else app.choose(current().id)
        break
      case 'preview':
        current()
        if (editor) editor.runPreview()
        else app.preview(index)
        break
      case 'stop':
        app.close()
        break
      case 'create':
      case 'edit': {
        check(!editor || op === 'edit', 'draft_open')
        const source = op === 'create' ? empty() : current()
        const scene = patch(board, source, q.changes, !!draft)
        check(op === 'create' || JSON.stringify(source) !== JSON.stringify(scene), 'unchanged')
        affected = scene.id
        if (editor && draft) {
          editor.accept({ ...draft, scene })
          broadcast = true
        } else {
          app.checkpoint()
          if (op === 'create') rows.push(scene)
          else rows[index] = scene
          await nextTick()
          app.choose(scene.id)
        }
        step()
        break
      }
      case 'move': {
        check(!editor, 'draft_open')
        const to = q.position
        check(typeof to === 'number' && Number.isInteger(to) && to >= 1 && to <= rows.length)
        const row = current()
        check(to - 1 !== index, 'unchanged')
        app.checkpoint()
        rows.splice(index, 1)
        rows.splice(to - 1, 0, row)
        await nextTick()
        app.choose(row.id)
        step()
        break
      }
      case 'undo':
      case 'redo': {
        const redo = op === 'redo'
        check(redo ? state.future : state.past, 'no_history')
        if (editor) {
          editor.step(redo)
          broadcast = true
        } else app.undo(redo)
        state.past += redo ? 1 : -1
        state.future += redo ? -1 : 1
        break
      }
      case 'discard':
        check(editor && state.ownedDraft, 'protected_draft')
        current()
        app.discard()
        state.past = state.future = 0
        state.ownedDraft = false
        break
      case 'save': {
        check(editor && state.ownedDraft, 'protected_draft')
        const changed = JSON.stringify(current()) !== JSON.stringify(rows[index])
        editor.save()
        state.past = changed ? 1 : 0
        state.future = 0
        state.ownedDraft = false
        break
      }
      default: {
        if (art) {
          affected = art.id
          if (editor && draft) {
            editor.accept({ ...draft, scene: art })
            broadcast = true
          } else {
            app.checkpoint()
            rows[index] = art
            await nextTick()
            app.choose(art.id)
          }
        } else {
          check(extra)
          app.checkpoint()
          updateCurrent(app.board.value, extra.b)
          affected = extra.affected
          await nextTick()
          if (extra.select) app.choose(extra.select)
        }
        step()
      }
    }
    state.revision = uuid()
    await nextTick()
    if (broadcast) app.publish()
  } finally {
    state.own = false
  }
  const applied = state.revision
  check(await app.saved(), 'check_state')
  check(applied === state.revision && grant === state.session, 'check_state')
  return { ...status(), affected, galleryId: media?.concept.id ?? extra?.galleryId }
}
