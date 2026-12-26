import { watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { clone } from '@/project/model'
import { sceneImages } from '@/project/artwork'
import { visual, visualDraft, type Update } from '../sharedDraft'
import { tr } from '@/app/i18n'
import type { useInvitation } from './useInvitation'
import type { Bindings } from './bindings'
/**
 * Serialize draft updates and track host revisions.
 * @param dependencies - Shared editor, invitation state and active draft.
 * @returns Publication and change handlers.
 */
export function useDraftPublisher(dependencies: ReturnType<typeof useInvitation> & Bindings) {
  const { url, linkState, props, fail, expanded, stop } = dependencies
  let writes = Promise.resolve()
  /**
   * Send the current draft and permitted media to the active session.
   * @param reply - Optional reply fields.
   * @returns Nothing.
   */
  function publish(reply: Partial<Update> = {}) {
    if (!url.value) return
    const token = url.value.split('#')[1]
    const { board, draft, ...meta } = linkState.current
    const images =
      board && draft
        ? [
            ...sceneImages({
              ...board,
              scenes: [...board.scenes, draft.scene, ...Object.values(draft.linked)],
            }),
          ]
        : []
    // Only refresh the preview context on opening an editor or importing art.
    const context = linkState.contextChanged ? JSON.stringify({ context: board ?? null }) : null
    linkState.contextChanged = false
    const json = JSON.stringify({
      ...meta,
      receipt: draft && linkState.receipt,
      draft: draft && visualDraft(draft),
      warning: props.warning ? tr('unsaved') : '',
      ...reply,
    })
    // Serialize IPC calls too. A large snapshot must never arrive after a newer one.
    writes = writes
      .then(() =>
        invoke<void>('publish_share', { token, context, json, images, audio: board?.track?.file }),
      )
      .catch(fail)
  }
  /**
   * Record a desktop revision and notify connected editors.
   * @param ack - Optional request acknowledgement.
   * @returns Nothing.
   */
  function changed(ack?: string) {
    if (!url.value) return
    const editor = props.editor
    const previous = linkState.current.board
    linkState.current = { rev: ++linkState.rev, session: linkState.session }
    if (editor) {
      linkState.current.history = { undo: editor.canUndo, redo: editor.canRedo }
      linkState.current.draft = editor.snapshot()
      const { scenes, offset, title, track, gallery } = props.board
      linkState.current.board =
        !linkState.contextChanged && previous
          ? previous
          : clone({
              scenes: scenes.map(visual),
              offset,
              title,
              track,
              gallery: gallery?.map(({ id, title, image }) => ({ id, title, image })),
            })
    }
    publish({ ack })
  }
  watch(
    () => props.editor,
    () => {
      linkState.session++
      if (!props.editor && !url.value) expanded.value = false
      linkState.contextChanged = true
      changed(linkState.closing)
      linkState.closing = undefined
    },
  )
  watch(
    () => props.warning,
    () => publish(),
  )
  watch(() => props.board, stop)
  return { publish, changed }
}
