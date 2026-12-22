import { onUnmounted, shallowRef } from 'vue'
import type { Strip } from './spans'

export function useStripDrag(apply: (bar: Strip, start: number, end: number) => void) {
  const range = shallowRef<{ start: number; end: number }>()
  let pressed: { bar: Strip; row: number; id: number; x: number; y: number; origin: number } | undefined
  let scroll = 0
  let dragged = false
  function begin(bar: Strip, row: number, e: PointerEvent) {
    if (pressed || e.button !== 0 || bar.mark?.layer.locked) return
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    pressed = { bar, row, id: e.pointerId, x: e.clientX, y: e.clientY, origin: e.clientY }
    dragged = false
    window.addEventListener('keydown', escape)
    window.addEventListener('blur', cancel)
  }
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
  function move(e: PointerEvent) {
    if (!pressed || e.pointerId !== pressed.id) return
    if (!dragged && Math.abs(e.clientY - pressed.origin) < 5) return
    dragged = true
    pressed.y = e.clientY
    locate()
    if (!scroll) scroll = requestAnimationFrame(autoScroll)
  }
  function escape(e: KeyboardEvent) {
    if (e.key === 'Escape') cancel()
  }
  function cancel() {
    pressed = undefined
    range.value = undefined
    cancelAnimationFrame(scroll)
    scroll = 0
    window.removeEventListener('keydown', escape)
    window.removeEventListener('blur', cancel)
  }
  function finish(e: PointerEvent) {
    if (!pressed || pressed.id !== e.pointerId) return
    move(e)
    const bar = pressed.bar,
      selection = range.value
    cancel()
    if (selection) apply(bar, selection.start, selection.end)
  }
  function suppressClick(e: MouseEvent) {
    if (dragged && e.detail) {
      e.stopImmediatePropagation()
      dragged = false
    }
  }
  onUnmounted(cancel)
  return { range, begin, move, finish, cancel, suppressClick }
}
