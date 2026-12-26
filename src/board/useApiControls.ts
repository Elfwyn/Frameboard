import type Player from '@/playback/Player.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { ref, shallowRef, watch } from 'vue'
import { helpTopic } from '@/handbook/help'
import { type Args } from '@/api/handlers/edits'
import { useLocalApi } from '@/api/localApi'
import type { useBoardMusic } from './toolbar/useBoardMusic'
import type { useConceptGallery } from './toolbar/useConceptGallery'
import type { useBoardCommands } from './useBoardCommands'
import type { useBoardState } from './useBoardState'
import type { useSceneActions } from './scenes/useSceneActions'
/**
 * Wire the active board and player to the local API.
 * @param dependencies - Board, command handlers and playback controls exposed to the local API.
 * @returns Grant state, pending requests and notification handlers.
 */
export function useApiControls(
  dependencies: ReturnType<typeof useBoardMusic> &
    ReturnType<typeof useConceptGallery> &
    ReturnType<typeof useBoardCommands> &
    ReturnType<typeof useBoardState> &
    ReturnType<typeof useSceneActions>,
) {
  const {
    showMusic,
    toggleGallery,
    option,
    board,
    transport,
    annotated,
    stripsEnabled,
    diskCurrent,
    saved,
    checkpoint,
    undo,
    chosen,
    liveEditor,
    chooseRow,
    openEditor,
    play,
    closePreview,
    editor,
    share,
    ready,
    selection,
    adjusting,
    asset,
    rhythmOpen,
    videoOpen,
    galleryOpen,
    drag,
    musicBusy,
    playing,
    focused,
    importing,
    exporting,
    chosenId,
  } = dependencies
  const apiPlayer = ref<InstanceType<typeof Player>>()
  const requested = shallowRef<{ name: string; valid: () => boolean }>()
  const jobLabels = {
    new: 'newBoard',
    open: 'openProject',
    audio: 'loadTrack',
    clips: 'clipExport',
    originals: 'originalVideos',
    settings: 'settings',
    help: 'handbook',
    rhythm: 'rhythm',
    gallery: 'gallery',
  } as const
  /**
   * Dispatch a still-valid request after the user accepts it.
   * @returns Nothing.
   */
  function approveRequest() {
    const job = requested.value
    requested.value = undefined
    if (!job || !job.valid()) return
    // These actions are dispatched only by the user's own button press.
    switch (job.name) {
      case 'rhythm':
        showMusic(true)
        break
      case 'gallery':
        toggleGallery()
        break
      case 'originals':
        apiPlayer.value?.originals()
        break
      case 'help':
        option('handbook')
        break
      default:
        option(job.name)
    }
  }
  const {
    mode: apiMode,
    stop: stopApi,
    switching: apiSwitching,
    invalidate: apiChanged,
  } = useLocalApi({
    board,
    tools: {
      transport,
      display: { annotated, ribbon: ribbonVisible, strips: stripsEnabled },
      /**
       * Forward a playback operation to the active preview.
       * @param action - Requested action.
       * @returns Nothing.
       */
      player: (action: Args) => apiPlayer.value?.controlPlayback(action),
      /**
       * Show a time-limited action for explicit user approval.
       * @param name - Requested action name.
       * @param valid - Callback checking whether the request is current.
       * @returns Nothing.
       */
      offer: (name, valid) => {
        const job = { name, valid }
        requested.value = job
        setTimeout(() => {
          if (requested.value === job) requested.value = undefined
        }, 60000)
      },
    },
    diskCurrent,
    saved,
    checkpoint,
    /**
     * Step workspace history without switching projects.
     * @param redo - True to redo instead of undo.
     * @returns Nothing.
     */
    undo: (redo) => undo(redo, true),
    /**
     * Read the active row identity.
     * @returns The selected scene ID if any.
     */
    selected: () => chosen.value?.id,
    /**
     * Access the currently mounted editor.
     * @returns The editor instance if present.
     */
    editor: () => liveEditor.value,
    choose: chooseRow,
    open: openEditor,
    /**
     * Check the preview state.
     * @returns Whether a preview is open.
     */
    previewing: () => play.value !== undefined,
    /**
     * Open playback at a given scene.
     * @param i - Zero-based scene index.
     * @returns Nothing.
     */
    preview: (i) => {
      play.value = i
    },
    close: closePreview,
    /**
     * Close the editor without committing its draft.
     * @returns Nothing.
     */
    discard: () => {
      editor.value = undefined
    },
    /**
     * Notify connected editors of a draft change.
     * @returns Nothing.
     */
    publish: () => share.value?.changed(),
    /**
     * Check whether user activity precludes an API request.
     * @param playback - Whether the command controls playback.
     * @returns Whether the operation must wait.
     */
    blocked: (playback = false) =>
      !ready.value ||
      !!selection.value ||
      !!helpTopic.value ||
      adjusting.value !== undefined ||
      !!asset.value ||
      rhythmOpen.value ||
      videoOpen.value ||
      galleryOpen.value ||
      drag.value >= 0 ||
      (musicBusy.value && play.value === undefined && !(playback && playing.value)) ||
      focused.value ||
      importing.value ||
      exporting.value ||
      !!document.querySelector('.q-dialog, .q-menu, input:focus, textarea:focus, select:focus'),
  })
  watch([apiMode, board, play, editor, chosenId], () => {
    requested.value = undefined
  })
  /**
   * Invalidate stale API requests and publish the new draft.
   * @returns Nothing.
   */
  function drawingChanged() {
    apiChanged()
    share.value?.changed()
  }
  return {
    apiChanged,
    apiMode,
    apiSwitching,
    stopApi,
    requested,
    jobLabels,
    approveRequest,
    apiPlayer,
    drawingChanged,
  }
}
