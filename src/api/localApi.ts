import { Channel, invoke } from '@tauri-apps/api/core'
import { onUnmounted, provide, ref, watch } from 'vue'
import type { Clip } from '@/media/video/library'
import type { FrameIndex } from '@/media/video/credits'
import { uuid } from '@/project/identity'
import { check, Rejected } from './handlers/edits'
import { control, type Access, type ApiSession, type Message, type Workspace } from './session'
import { createDispatcher } from './dispatch'

/**
 * Manage loopback access, grants and revisions.
 * @param app - Workspace adapter.
 * @returns Session controls and invalidation callbacks.
 */
export function useLocalApi(app: Workspace) {
  const mode = ref<Access>('')
  const switching = ref(false)
  const error = ref<'' | 'apiError' | 'apiStopError'>('')
  const state: ApiSession = {
    mode,
    session: 0,
    revision: '',
    own: false,
    ownedDraft: false,
    past: 0,
    future: 0,
  }
  const handle = createDispatcher(app, state)
  const videoKey = ref('')
  const sharedTitle = ref('')
  /**
   * Toggle access to the selected scrubber source.
   * @param clip - Selected clip.
   * @param source - Inspected frame index.
   * @returns A promise that resolves on completion.
   */
  async function shareVideo(clip: Clip, source: FrameIndex) {
    const grant = state.session
    check(mode.value === 'write' && !switching.value && source.times.length)
    const remove = clip.token === videoKey.value
    const key = uuid()
    await invoke('share_api_video', { source: remove ? null : clip.token, key })
    if (grant !== state.session) return
    state.shared = remove ? undefined : { id: uuid(), clip: { ...clip, token: key }, source }
    sharedTitle.value = remove ? '' : clip.file
    videoKey.value = remove ? '' : clip.token
    invalidate()
  }
  /**
   * Advance the API revision and reset history for external edits.
   * @returns Nothing.
   */
  function invalidate() {
    if (!mode.value) return
    state.revision = uuid()
    if (!state.own) {
      state.past = state.future = 0
      state.ownedDraft = false
    }
  }
  // An import, external refresh or manual workspace undo may expose a
  // different project. Never carry the grant across a board replacement.
  watch(
    app.board,
    () => {
      if (!state.own && (mode.value || switching.value)) stop()
    },
    { flush: 'sync' },
  )
  watch(() => mode.value && app.board.value, invalidate, { deep: true })
  watch(app.editor, invalidate)
  watch([app.selected, app.previewing], () => {
    if (mode.value) state.revision = uuid()
  })
  // The dialog and the desktop badge use the same session state. Revoke
  // before changing permissions, so an old reader can never become a writer.
  /**
   * Revoke the previous grant before enabling a new access level.
   * @param next - Requested access level.
   * @returns A promise that resolves on completion.
   */
  async function change(next: Access) {
    if (switching.value || next === mode.value || (!mode.value && next === 'write')) return
    const board = app.board.value
    const grant = ++state.session
    state.shared = undefined
    videoKey.value = ''
    sharedTitle.value = ''
    switching.value = true
    error.value = ''
    try {
      if (mode.value) {
        await invoke('disable_api')
        mode.value = ''
      }
      if (!next || board !== app.board.value || grant !== state.session) return
      const incoming = new Channel<Message>()
      /**
       * Dispatch an IPC request only while its grant is current.
       * @param message - Desktop request envelope.
       * @returns A promise that resolves on completion.
       */
      incoming.onmessage = async (message) => {
        if (grant !== state.session) return
        let result
        try {
          result = switching.value ? { error: 'busy' } : await handle(message, grant)
        } catch (e) {
          result = { error: e instanceof Rejected ? e.message : 'invalid' }
        }
        if (grant === state.session) await invoke('api_response', { id: message.id, result })
      }
      await invoke('enable_api', { incoming, write: next === 'write' })
      if (board !== app.board.value || grant !== state.session) {
        await invoke('disable_api')
        return
      }
      mode.value = next
      invalidate()
    } catch {
      // Ignore callbacks even when IPC failed after starting a listener.
      ++state.session
      try {
        await invoke('disable_api')
        mode.value = ''
        if (next) error.value = 'apiError'
      } catch {
        error.value = 'apiStopError'
      }
    } finally {
      switching.value = false
    }
  }
  /**
   * Revoke API access and invalidate pending startup.
   * @returns Nothing.
   */
  function stop() {
    if (switching.value) ++state.session
    else void change('')
  }
  onUnmounted(stop)
  provide(control, { shareVideo, videoKey, sharedTitle, mode, switching, error, change })

  return { mode, switching, stop, invalidate }
}
