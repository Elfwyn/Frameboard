import { ribbonVisible } from '@/ui/ribbon/visibility'
import { computed } from 'vue'
import { type Scene, clone } from '@/project/model'
import { editHistory } from '@/project/editHistory'
import { isLayer } from '@/project/layers/effects'
import type { useDrawingState } from './useDrawingState'
import type { Bindings } from './bindings'
import type { useToolSelection } from './tools/useToolSelection'
/**
 * Keep selection and linked layers synchronized across undo and redo.
 * @param dependencies - Draft, linked scenes, active tool and selected layer.
 * @returns Snapshot and history controls.
 */
export function useDrawingHistory(
  dependencies: ReturnType<typeof useDrawingState> & Bindings & ReturnType<typeof useToolSelection>,
) {
  const {
    selectedLevel,
    owners,
    linked,
    index,
    editScenes,
    draft,
    sharedSelection,
    travelTarget,
    selected,
    props,
    gesture,
    emit,
    loading,
    pendingImage,
    choose,
  } = dependencies
  // Keep controls bound to the same layer after undo, even in a later scene.
  // Store the index in its owning scene, not the combined canvas order.
  /**
   * Locate the selected layer in its original scene.
   * @returns Owner and mark indices when the ribbon has focus.
   */
  function ribbonFocus() {
    const m = selectedLevel.value
    if (!ribbonVisible.value || !m) return
    const owner = owners.find((i) => linked.value[i].marks.includes(m)) ?? index
    return { owner, position: editScenes.value[owner].marks.indexOf(m) }
  }
  const {
    remember: capture,
    step,
    canUndo: localUndo,
    canRedo: localRedo,
  } = editHistory(
    () => clone({ scene: draft.value, linked: linked.value, focus: ribbonFocus() }),
    ({ scene, linked: shared, focus }) => {
      draft.value = scene
      linked.value = shared
      const layer = focus && linked.value[focus.owner]?.marks[focus.position]
      sharedSelection.value = layer && isLayer(layer) ? layer : undefined
      travelTarget.value = undefined
      selected.value = focus?.owner === index ? focus.position : -1
    },
  )
  const canUndo = computed(() => props.remote?.undo ?? localUndo.value)
  const canRedo = computed(() => props.remote?.redo ?? localRedo.value)
  /**
   * Coalesce draft change notifications until model updates settle.
   * @returns Nothing.
   */
  function completed() {
    if (gesture.scheduled) return
    gesture.scheduled = true
    // remember() can precede a mutation. Wait for v-model replacements too.
    queueMicrotask(() => {
      gesture.scheduled = false
      emit('changed')
    })
  }
  /**
   * Capture an undo point and defer notification during slider gestures.
   * @param previous - Snapshot before the change.
   * @returns Nothing.
   */
  function record(previous?: Parameters<typeof capture>[0]) {
    if (!props.remote) capture(previous)
    const input = document.activeElement
    if (input instanceof HTMLInputElement && input.type === 'range' && input.matches(':active')) {
      if (gesture.range === input) return
      gesture.range = input
      /**
       * End slider grouping and detach temporary listeners.
       * @returns Nothing.
       */
      function done() {
        gesture.range = undefined
        input!.removeEventListener('change', done)
        input!.removeEventListener('blur', done)
        window.removeEventListener('pointerup', done)
        window.removeEventListener('pointercancel', done)
        completed()
      }
      input.addEventListener('change', done)
      input.addEventListener('blur', done)
      window.addEventListener('pointerup', done)
      window.addEventListener('pointercancel', done)
      return
    }
    completed()
  }
  /**
   * Checkpoint the scene together with its linked owners.
   * @param previous - Snapshot before the change.
   * @returns Nothing.
   */
  function remember(previous?: Scene) {
    record(previous ? { scene: previous, linked: clone(linked.value), focus: undefined } : undefined)
  }
  /**
   * Route an undo or redo to local history or the desktop peer.
   * @param redo - True to redo instead of undo.
   * @returns Nothing.
   */
  function undo(redo = false) {
    if (loading.value || gesture.pointer !== undefined) return
    if (pendingImage.value) {
      choose()
      return
    }
    if (props.remote) emit('action', redo ? 'redo' : 'undo')
    else {
      step(redo)
      completed()
    }
  }
  return { remember, record, ribbonFocus, capture, undo, step, canUndo, canRedo }
}
