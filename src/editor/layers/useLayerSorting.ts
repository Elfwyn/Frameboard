import { type LayerMark } from '@/project/layers/effects'
import { type Level } from '@/project/layers/layerOrder'
import type { useLayerList } from './useLayerList'
import type { Bindings } from './bindings'
/**
 * Coordinate row dragging and layer actions.
 * @param dependencies - Layer list, drag state and reordering callbacks.
 * @returns Drag state, sorting and context menu commands.
 */
export function useLayerSorting(dependencies: ReturnType<typeof useLayerList> & Bindings) {
  const { rows, moving, emit, list, target, dragIndex, properties } = dependencies
  let startY = 0
  /**
   * Begin pointer reordering for a panel row.
   * @param e - Originating user interface event.
   * @param m - Drawing mark.
   * @returns Nothing.
   */
  function beginMove(e: PointerEvent, m: Level) {
    if (e.button !== 0 || m?.layer.locked || rows.value.length < 2) return
    const grip = e.currentTarget as HTMLElement
    grip.focus({ preventScroll: true })
    grip.setPointerCapture(e.pointerId)
    startY = e.clientY
    moving.value = m
    emit('select', m)
  }
  /**
   * Identify the drop position during a row drag.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function move(e: PointerEvent) {
    if (moving.value === undefined || !list.value) return
    if (Math.abs(e.clientY - startY) < 4) {
      target.value = -1
      return
    }
    const box = list.value.getBoundingClientRect()
    if (e.clientY < box.top + 25) list.value.scrollTop -= 14
    if (e.clientY > box.bottom - 25) list.value.scrollTop += 14
    // Use the row bounds even over gaps, disabled controls or captured pointers.
    const items = [...list.value.querySelectorAll<HTMLElement>('[data-level]')]
    const hit = items.findIndex((el) => e.clientY < el.getBoundingClientRect().bottom)
    const index = hit < 0 ? items.length - 1 : hit
    target.value =
      index === dragIndex.value ||
      e.clientX < box.left - 20 ||
      e.clientX > box.right + 20 ||
      e.clientY < box.top - 40 ||
      e.clientY > box.bottom + 40
        ? -1
        : index
  }
  /**
   * Abort reordering on Escape.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function cancelByKey(e: KeyboardEvent) {
    if (moving.value === undefined) return
    e.stopPropagation()
    cancelMove()
  }
  /**
   * Clear the pending layer move.
   * @returns Nothing.
   */
  function cancelMove() {
    moving.value = undefined
    target.value = -1
  }
  /**
   * Request a change in stacking order.
   * @param m - Drawing mark.
   * @param delta - Signed offset.
   * @returns Nothing.
   */
  function order(m: Level, delta: number) {
    properties.value?.hide()
    emit('order', m, delta)
  }
  /**
   * Commit the requested layer move.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function drop(e: PointerEvent) {
    move(e)
    const m = moving.value
    const from = dragIndex.value
    const to = target.value
    cancelMove()
    if (m !== undefined && from >= 0 && to >= 0) order(m, from - to)
  }
  /**
   * Show the property menu for the selected level.
   * @param m - Drawing mark.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function show(m: LayerMark, e: MouseEvent) {
    if (m.layer.locked) return
    emit('select', m)
    properties.value?.show(e)
  }
  /**
   * Close the menu and emit the selected layer action.
   * @param m - Drawing mark.
   * @param a - Requested layer operation.
   * @returns Nothing.
   */
  function action(m: LayerMark, a: 'travel' | 'delete' | 'upload' | 'wand') {
    properties.value?.hide()
    emit('action', m, a)
  }
  return { show, order, beginMove, move, drop, cancelMove, cancelByKey, action }
}
