import { clone } from '@/project/model'
import type { useDrawingState } from '../useDrawingState'
import type { useDrawingHistory } from '../useDrawingHistory'
import type { Bindings } from '../bindings'
/**
 * Finalize captured drawing gestures.
 * @param dependencies - Current gesture, edited scene and history callbacks.
 * @returns The release handler.
 */
export function usePointerFinish(
  dependencies: ReturnType<typeof useDrawingState> & ReturnType<typeof useDrawingHistory> & Bindings,
) {
  const {
    gesture,
    turning,
    panning,
    tracing,
    record,
    ribbonFocus,
    mark,
    draft,
    selected,
    remember,
    linked,
    armed,
    pendingImage,
  } = dependencies
  /**
   * Validate the completed mark and record changed geometry.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function finish(e: PointerEvent) {
    if (e.pointerId !== gesture.pointer) return
    turning.value = undefined
    gesture.cropDrag = undefined
    gesture.pointer = undefined
    panning.value = false
    if (!gesture.drag) return
    tracing.value = false
    const { previous, creating, original, shared } = gesture.drag
    gesture.drag = null
    if (shared) {
      if (JSON.stringify(original) !== JSON.stringify(shared.m))
        record({ scene: previous, linked: shared.before, focus: ribbonFocus() })
      return
    }
    const m = mark.value
    const tooShort =
      m.type === 'mask'
        ? m.points!.length < 3
        : m.type === 'pip'
          ? Math.min(Math.abs(m.a[0] - m.b[0]), Math.abs(m.a[1] - m.b[1])) < 20
          : creating && m.type === 'pen'
            ? m.points!.length <= 2
            : ['arrow', 'note', 'zoom', 'start', 'split'].includes(m.type) &&
              Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1]) < 20
    if (tooShort) {
      draft.value = previous
      selected.value = -1
      return
    }
    if (creating) remember(previous)
    else if (JSON.stringify(m) !== JSON.stringify(original))
      record({ scene: previous, linked: clone(linked.value), focus: ribbonFocus() })
    if (creating && armed.value !== 'pen') {
      armed.value = undefined
      pendingImage.value = undefined
    }
    if (creating && m.type === 'pen') selected.value = -1
  }
  return { finish }
}
