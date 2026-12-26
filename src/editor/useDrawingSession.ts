import { type Draft } from '@/sharing/sharedDraft'
import { tr } from '@/app/i18n'
import { computed } from 'vue'
import { clone } from '@/project/model'
import { motion } from '@/project/timeline/motion'
import type { useDrawingState } from './useDrawingState'
import type { useToolSelection } from './tools/useToolSelection'
import type { Bindings } from './bindings'
import type { useTextEditing } from './tools/useTextEditing'
import type { useImageEditing } from './tools/useImageEditing'
import type { useDrawingHistory } from './useDrawingHistory'
/**
 * Coordinate draft preview, saving and external synchronization.
 * @param dependencies - Scene bindings, edit history and active text and image tools.
 * @returns Draft commands, busy state and ribbon context.
 */
export function useDrawingSession(
  dependencies: ReturnType<typeof useDrawingState> &
    ReturnType<typeof useToolSelection> &
    Bindings &
    ReturnType<typeof useTextEditing> &
    ReturnType<typeof useImageEditing> &
    ReturnType<typeof useDrawingHistory>,
) {
  const {
    loading,
    gesture,
    menu,
    clearKeys,
    galleryOpen,
    emit,
    editScenes,
    wand,
    beforeCrop,
    travelTarget,
    layersOpen,
    armed,
    mark,
    selectedLevel,
    endText,
    endCrop,
    props,
    owners,
    linked,
    draft,
    editing,
    capture,
    pinned,
    sharedSelection,
    contour,
    fileTarget,
    selected,
  } = dependencies
  /**
   * Preview local edits with their linked source scenes.
   * @returns Nothing.
   */
  function runPreview() {
    if (loading.value || gesture.pointer !== undefined) return
    menu.value?.hide()
    clearKeys()
    galleryOpen.value = false
    emit('preview', editScenes.value)
  }
  const helpScreen = computed(() => {
    if (wand.value) return 'wand'
    if (beforeCrop.value) return 'crop'
    if (galleryOpen.value) return 'gallery'
    if (travelTarget.value) return 'move'
    if (layersOpen.value && !armed.value) return 'manage'
    switch (armed.value || mark.value?.type) {
      case 'pip':
      case 'split':
        return 'windows'
      case 'mask':
        return 'mask'
      case 'arrow':
      case 'start':
      case 'zoom':
      case 'note':
        return 'camera'
      default:
        return 'editor'
    }
  })
  const ribbonTabs = computed<Parameters<typeof tr>[0][]>(() => {
    if (wand.value) return ['wand']
    if (beforeCrop.value) return ['cropImage']
    const tabs: Parameters<typeof tr>[0][] = ['edit', 'drawDirection', 'picture', 'montage']
    if (selectedLevel.value) tabs.unshift('selectedLayer')
    return tabs
  })
  /**
   * Finalize active tools and submit the scene and linked drafts.
   * @returns Nothing.
   */
  function save() {
    if (loading.value || gesture.pointer !== undefined) return
    endText()
    endCrop()
    if (props.remote) {
      queueMicrotask(() => emit('action', 'save'))
      return
    }
    const changed = owners
      .filter((i) => JSON.stringify(linked.value[i]) !== JSON.stringify(props.scenes[i]))
      .map((i) => linked.value[i])
    const local = JSON.stringify(draft.value) !== JSON.stringify(props.scene)
    if (!local && !changed.length) {
      emit('close')
      return
    }
    if (local) draft.value.camera = motion(draft.value.marks)
    emit('save', clone(draft.value), clone(changed))
  }
  /**
   * Copy the active scene and linked owners.
   * @returns An independent draft.
   */
  function snapshot(): Draft {
    return clone({ scene: draft.value, linked: linked.value })
  }
  /**
   * Check for gestures, edits and pending notifications.
   * @returns Whether the editor must defer incoming changes.
   */
  function busy() {
    return !!(
      gesture.scheduled ||
      gesture.range ||
      loading.value ||
      editing.value ||
      gesture.pointer !== undefined ||
      wand.value ||
      beforeCrop.value ||
      document.querySelector(
        '.layer-panel input:focus, .layer-panel .moving, .q-menu input:not([type=range]):focus, .app-ribbon input:not([type=range]):focus',
      )
    )
  }
  /**
   * Apply an incoming draft and recover selection by mark ID.
   * @param value - Checked draft.
   * @returns Nothing.
   */
  function accept(value: Draft) {
    if (!props.remote) capture(undefined, true)
    const id = mark.value?.id
    pinned.value =
      sharedSelection.value =
      contour.value =
      travelTarget.value =
      fileTarget.value =
        undefined
    menu.value?.hide()
    draft.value = value.scene
    linked.value = value.linked
    selected.value = id ? value.scene.marks.findIndex((m) => m.id === id) : -1
  }
  return { save, runPreview, helpScreen, busy, snapshot, accept, ribbonTabs }
}
