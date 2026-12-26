import type { useDrawingState } from '../useDrawingState'
import type { Bindings } from '../bindings'
import type { Tool } from '../useDrawingState'
/**
 * Coordinate tool changes with pending gestures.
 * @param dependencies - Canvas layers, pointer state, current selection and draft.
 * @returns Selection, hit testing and cancellation commands.
 */
export function useToolSelection(dependencies: ReturnType<typeof useDrawingState> & Bindings) {
  const {
    hand,
    paint,
    pendingImage,
    pinned,
    sharedSelection,
    contour,
    menu,
    travelTarget,
    selectOnly,
    armed,
    selected,
    turning,
    gesture,
    draft,
    tracing,
    linked,
    viewport,
    panning,
    pressed,
    space,
  } = dependencies
  /**
   * Toggle the mask brush or eraser.
   * @param mode - Zero to erase or one to paint.
   * @returns Nothing.
   */
  function setPaint(mode: 0 | 1) {
    hand.value = false
    paint.value = paint.value === mode ? undefined : mode
  }
  /**
   * Clear transient selections and arm a tool.
   * @param type - Mark type.
   * @returns Nothing.
   */
  function choose(type?: Tool) {
    hand.value = false
    pendingImage.value = undefined
    pinned.value = undefined
    sharedSelection.value = undefined
    contour.value = undefined
    menu.value?.hide()
    travelTarget.value = undefined
    selectOnly.value = false
    armed.value = type
    selected.value = -1
  }
  /**
   * Switch between direct selection and drawing.
   * @returns Nothing.
   */
  function toggleSelection() {
    if (pendingImage.value) choose()
    travelTarget.value = undefined
    menu.value?.hide()
    selectOnly.value = !selectOnly.value
    armed.value = undefined
  }
  /**
   * Find a selectable mark at the event target.
   * @param target - Hit element.
   * @returns The mark index or minus one.
   */
  function hit(target: EventTarget | null) {
    if (!(target instanceof Element)) return -1
    const el = target.closest<SVGElement>('[data-mark],[data-pick]')
    return Number(el?.dataset.mark ?? el?.dataset.pick ?? -1)
  }
  /**
   * Compute the pointer angle around a rotation pivot.
   * @param e - Originating user interface event.
   * @param cx - Horizontal pivot.
   * @param cy - Vertical pivot.
   * @returns The angle in degrees.
   */
  function direction(e: PointerEvent, cx: number, cy: number) {
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
  }
  /**
   * Restore pre-drag artwork and release pointer capture.
   * @returns Nothing.
   */
  function cancelDrag() {
    turning.value = undefined
    if (gesture.cropDrag) draft.value.crop = gesture.cropDrag.start
    gesture.cropDrag = undefined
    tracing.value = false
    sharedSelection.value = undefined
    if (gesture.drag?.shared) linked.value = gesture.drag.shared.before
    else if (gesture.drag) draft.value = gesture.drag.previous
    if (gesture.pointer !== undefined && viewport.value?.hasPointerCapture(gesture.pointer))
      viewport.value.releasePointerCapture(gesture.pointer)
    gesture.drag = null
    gesture.pointer = undefined
    panning.value = false
    selected.value = -1
  }
  /**
   * Clear transient keyboard modes on focus loss.
   * @returns Nothing.
   */
  function clearKeys() {
    pressed.value = undefined
    space.value = false
  }
  return { choose, cancelDrag, hit, direction, clearKeys, toggleSelection, setPaint }
}
