import { onMounted, onUnmounted } from 'vue'
import { historyKey } from '@/project/editHistory'
import type { Bindings } from './bindings'
import type { useDrawingHistory } from './useDrawingHistory'
import type { useDrawingState } from './useDrawingState'
import type { useMaskTools } from './tools/useMaskTools'
import type { useImageEditing } from './tools/useImageEditing'
import type { useDrawingSession } from './useDrawingSession'
import type { useToolSelection } from './tools/useToolSelection'
import type { useLayerActions } from './tools/useLayerActions'
/**
 * Install drawing shortcuts and clipboard listeners for the editor lifetime.
 * @param dependencies - Editor state, history, layer tools and session commands.
 * @returns Nothing.
 */
export function useDrawingKeys(
  dependencies: Bindings &
    ReturnType<typeof useDrawingHistory> &
    ReturnType<typeof useDrawingState> &
    ReturnType<typeof useMaskTools> &
    ReturnType<typeof useImageEditing> &
    ReturnType<typeof useDrawingSession> &
    ReturnType<typeof useToolSelection> &
    ReturnType<typeof useLayerActions>,
) {
  const {
    props,
    undo,
    editing,
    menuOpen,
    wand,
    endWand,
    wandTool,
    space,
    beforeCrop,
    endCrop,
    gesture,
    save,
    galleryOpen,
    galleryTab,
    layersOpen,
    travelTarget,
    armed,
    pressed,
    shortcut,
    cancelDrag,
    mark,
    sharedSelection,
    selectOnly,
    choose,
    scale,
    reset,
    emit,
    remove,
    runPreview,
    toggleSelection,
    load,
    clearKeys,
  } = dependencies
  /**
   * Dispatch shortcuts according to the active editor tool.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    if (props.previewing || e.isComposing || e.defaultPrevented || e.key === 'F1') return
    if ((e.target as HTMLElement)?.matches('.inline-look input[type=range]') && historyKey(e, undo))
      return
    if (
      editing.value ||
      menuOpen.value ||
      (!wand.value &&
        document.querySelector(
          '.q-menu .layer-fields,.q-menu .image-controls,.source-actions,.cutout-picker,.ribbon-popup',
        )) ||
      (e.target as HTMLElement)?.matches('input,textarea')
    )
      return
    if (wand.value) {
      e.preventDefault()
      if (e.key === 'Escape') endWand()
      else if (e.key === 'Enter') wandTool.value?.apply()
      else if (e.key.toLowerCase() === 'i') wandTool.value?.invert()
      else if (historyKey(e, (redo) => wandTool.value?.undo(redo))) return
      else if (e.code === 'Space') space.value = true
      return
    }
    if (beforeCrop.value) {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        e.preventDefault()
        endCrop(true)
      } else if (e.key === 'Enter' && gesture.pointer === undefined) {
        e.preventDefault()
        endCrop()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
      return
    }
    if (e.key === 'Escape' && galleryOpen.value) {
      galleryOpen.value = false
      galleryTab.value?.focus({ preventScroll: true })
      return
    }
    if (
      e.key === 'Escape' &&
      layersOpen.value &&
      gesture.pointer === undefined &&
      !travelTarget.value &&
      !armed.value
    ) {
      layersOpen.value = false
      return
    }
    pressed.value = shortcut(e)
    if (e.code === 'Space') {
      e.preventDefault()
      space.value = true
      return
    }
    if (e.key === 'Escape') {
      if (gesture.pointer !== undefined) cancelDrag()
      else if (
        travelTarget.value ||
        armed.value ||
        mark.value ||
        sharedSelection.value ||
        selectOnly.value
      )
        choose()
      else if (scale.value > 1) reset()
      else emit('close')
      return
    }
    if (gesture.pointer !== undefined) return
    if (historyKey(e, undo)) return
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      remove()
    }
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    } else if (e.key.toLowerCase() === 'r' && !e.repeat) runPreview()
    else if (e.key === '0') reset()
    else if (e.key.toLowerCase() === 'v' && !e.repeat) toggleSelection()
    else if (e.key === 'p') choose(armed.value === 'pen' ? undefined : 'pen')
  }
  /**
   * Reset momentary tool shortcuts on key release.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function release(e: KeyboardEvent) {
    pressed.value = shortcut(e)
    if (e.code === 'Space') space.value = false
  }
  /**
   * Load the pasted artwork when preview is inactive.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function paste(e: ClipboardEvent) {
    if (!props.previewing && e.clipboardData?.files.length) load(e.clipboardData.files[0])
  }
  onMounted(() => {
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', clearKeys)
    window.addEventListener('paste', paste)
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', release)
    window.removeEventListener('blur', clearKeys)
    window.removeEventListener('paste', paste)
  })
}
