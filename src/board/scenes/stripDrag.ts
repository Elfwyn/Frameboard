import { onUnmounted, shallowRef } from 'vue'
import type { Strip } from '@/project/timeline/spans'

/**
 * Track pointer resizing across scene rows.
 * @param apply - Callback that commits the new range.
 * @returns Drag handlers and the proposed range.
 */
export function useStripDrag(apply: (bar: Strip, start: number, end: number) => void) {
  const range = shallowRef<{ start: number; end: number }>()
  let pressed: { bar: Strip; row: number; id: number; x: number; y: number; origin: number } | undefined
  let scroll = 0
  let dragged = false
  /**
   * Capture a strip edge for resizing.
   * @param bar - Image strip.
   * @param row - Zero-based row index.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function begin(bar: Strip, row: number, e: PointerEvent) {
    if (pressed || e.button !== 0 || bar.mark?.layer.locked) return
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    pressed = { bar, row, id: e.pointerId, x: e.clientX, y: e.clientY, origin: e.clientY }
    dragged = false
    window.addEventListener('keydown', escape)
    window.addEventListener('blur', cancel)
  }
  /**
   * Determine the range under the captured pointer.
   * @returns Nothing.
   */
  function locate() {
    if (!pressed) return
    const { bar, row, x, y } = pressed
    const el = document
      .elementFromPoint(x, Math.max(1, Math.min(innerHeight - 1, y)))
      ?.closest<HTMLElement>('.scene')
    if (!el) return
    const i = Number(el.dataset.index)
    let start = bar.owner,
      end = bar.last
    if (i < start) start = i
    else if (i > end) end = i
    else if (row === start) start = i
    else if (row === end) end = i
    if (start !== range.value?.start || end !== range.value?.end) range.value = { start, end }
  }
  /**
   * Scroll near the viewport edge while dragging.
   * @returns Nothing.
   */
  function autoScroll() {
    scroll = 0
    if (!pressed) return
    const y = pressed.y
    const speed = y < 60 ? -14 : y > innerHeight - 60 ? 14 : 0
    if (!speed) return
    const before = scrollY
    window.scrollBy(0, speed)
    if (before !== scrollY) {
      locate()
      scroll = requestAnimationFrame(autoScroll)
    }
  }
  /**
   * Update the proposed strip range after crossing the drag threshold.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function move(e: PointerEvent) {
    if (!pressed || e.pointerId !== pressed.id) return
    if (!dragged && Math.abs(e.clientY - pressed.origin) < 5) return
    dragged = true
    pressed.y = e.clientY
    locate()
    if (!scroll) scroll = requestAnimationFrame(autoScroll)
  }
  /**
   * Cancel the pending resize on Escape.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function escape(e: KeyboardEvent) {
    if (e.key === 'Escape') cancel()
  }
  /**
   * Clear drag state and temporary event listeners.
   * @returns Nothing.
   */
  function cancel() {
    pressed = undefined
    range.value = undefined
    cancelAnimationFrame(scroll)
    scroll = 0
    window.removeEventListener('keydown', escape)
    window.removeEventListener('blur', cancel)
  }
  /**
   * Commit the proposed range on pointer release.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function finish(e: PointerEvent) {
    if (!pressed || pressed.id !== e.pointerId) return
    move(e)
    const bar = pressed.bar,
      selection = range.value
    cancel()
    if (selection) apply(bar, selection.start, selection.end)
  }
  /**
   * Prevent a completed drag from opening the strip editor.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function suppressClick(e: MouseEvent) {
    if (dragged && e.detail) {
      e.stopImmediatePropagation()
      dragged = false
    }
  }
  onUnmounted(cancel)
  return { range, begin, move, finish, cancel, suppressClick }
}
