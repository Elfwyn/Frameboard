import { clamp } from '@/project/timeline/motion'
import type { useRailWindow } from './useRailWindow'
/**
 * Bind keyboard, wheel and drag navigation to the scene rail.
 * @param dependencies - Visible rows, drag state and rail navigation commands.
 * @returns Rail input handlers.
 */
export function useRailInput(dependencies: ReturnType<typeof useRailWindow>) {
  const {
    hover,
    current,
    count,
    capacity,
    jump,
    hide,
    bound,
    visible,
    center,
    peek,
    last,
    drag,
    first,
    list,
    row,
    schedule,
  } = dependencies
  /**
   * Dispatch rail navigation shortcuts.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function keyboard(e: KeyboardEvent) {
    const at = hover.value >= 0 ? hover.value : current.value
    let i = at
    switch (e.key) {
      case 'Home':
        i = 0
        break
      case 'End':
        i = count.value - 1
        break
      case 'PageUp':
        i -= capacity.value
        break
      case 'PageDown':
        i += capacity.value
        break
      case 'ArrowUp':
        i--
        break
      case 'ArrowDown':
        i++
        break
      case 'Enter':
        jump(at)
        break
      case 'Escape':
        hide()
        return
      default:
        return
    }
    e.preventDefault()
    i = bound(i)
    if (!visible(i)) center(i)
    peek(i)
  }
  let wheelDelta = 0
  /**
   * Move the rail preview by accumulated wheel distance.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function wheel(e: WheelEvent) {
    if (e.ctrlKey || !last.value || !e.deltaY || drag.capture !== undefined) return
    e.preventDefault()
    wheelDelta += e.deltaMode ? e.deltaY * 32 : e.deltaY
    if (Math.abs(wheelDelta) < 30) return
    const step = Math.sign(wheelDelta)
    wheelDelta = 0
    const offset = hover.value < 0 ? 0 : hover.value - first.value
    first.value = clamp(first.value + step, 0, last.value)
    peek(first.value + offset)
  }
  /**
   * Update the scene preview under the pointer.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function scrub(e: PointerEvent) {
    if (e.pointerType === 'touch' && drag.capture === undefined) return
    const box = list.value!.getBoundingClientRect()
    const fraction = clamp((e.clientY - box.top) / box.height, 0, 1)
    const i = bound(Math.floor(fraction * count.value))
    // Match the tile beside the pointer so that moving left selects the same scene.
    first.value = clamp(
      i - Math.min(capacity.value - 1, Math.floor(fraction * capacity.value)),
      0,
      last.value,
    )
    peek(i, e.clientY)
    if (drag.capture === e.pointerId) {
      current.value = i
      row(i)?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
  }
  /**
   * Capture the rail pointer for scrubbing.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function begin(e: PointerEvent) {
    if (e.button !== 0 || drag.capture !== undefined) return
    drag.capture = e.pointerId
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    scrub(e)
  }
  /**
   * Navigate to the chosen row and end scrubbing.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function release(e: PointerEvent) {
    if (drag.capture !== e.pointerId) return
    drag.capture = undefined
    if (e.type === 'pointerup' && hover.value >= 0) jump(hover.value)
    else schedule()
    if (e.pointerType === 'touch') hide()
  }
  return { wheel, keyboard, scrub, begin, release }
}
