import { computed } from 'vue'
import { clamp } from '@/project/timeline/motion'
import { sortedMarkers } from '@/project/timeline/rhythm'
import type { useWaveNavigation } from '../useWaveNavigation'
import type { Bindings } from '../bindings'
/**
 * Bind pointer editing and keyboard nudges to marker history.
 * @param dependencies - Waveform coordinates, playback controls and editable beat markers.
 * @returns Marker selection and editing actions.
 */
export function useBeatMarkers(dependencies: ReturnType<typeof useWaveNavigation> & Bindings) {
  const {
    marks,
    visible,
    drag,
    span,
    width,
    panning,
    at,
    wave,
    selected,
    pointer,
    jump,
    left,
    pause,
    pan,
    candidates,
    round,
    duration,
    emit,
    props,
    time,
  } = dependencies
  const displayed = computed(() => marks.value.filter((t) => visible(t) && t !== drag.value?.original))
  /**
   * Locate a marker within a screen-space tolerance.
   * @param times - Ordered timestamps.
   * @param x - Pointer position.
   * @param pixels - Maximum distance in pixels.
   * @returns The nearest qualifying time if present.
   */
  function nearest(times: number[], x: number, pixels: number) {
    const radius = (span.value * pixels) / width.value
    return times.reduce<number | undefined>(
      (best, t) => (Math.abs(t - x) < (best === undefined ? radius : Math.abs(best - x)) ? t : best),
      undefined,
    )
  }
  /**
   * Begin dragging a beat marker or panning the waveform.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function press(e: PointerEvent) {
    if (drag.value || panning.value || (e.button !== 0 && e.button !== 2)) return
    const x = at(e)
    wave.value!.focus({ preventScroll: true })
    if (e.button === 2) {
      selected.value = undefined
      pointer.value = e.target === wave.value ? x : undefined
      jump(x)
      return
    }
    const original = e.target === wave.value ? nearest(displayed.value, x, 6) : undefined
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    if (original === undefined) {
      selected.value = undefined
      panning.value = { id: e.pointerId, x: e.clientX, origin: left.value }
      return
    }
    drag.value = { id: e.pointerId, start: x, original, current: original }
    pointer.value = original
    pause()
  }
  /**
   * Update the tentative time and snap to nearby candidates.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function move(e: PointerEvent) {
    const scroll = panning.value
    if (scroll) {
      if (scroll.id === e.pointerId) {
        pan(scroll.origin + ((scroll.x - e.clientX) * span.value) / width.value)
        pointer.value = at(e)
      }
      return
    }
    const d = drag.value
    if (!d && e.target !== wave.value) pointer.value = undefined
    else if (!d) {
      const x = at(e)
      pointer.value = nearest(displayed.value, x, 6) ?? nearest(candidates.value, x, 5) ?? x
    } else if (e.pointerId === d.id) {
      const next = round(d.original + at(e) - d.start)
      d.current = round(clamp(next, 0.01, duration.value - 0.01))
      pointer.value = d.current
    }
  }
  /**
   * Normalize marker times and emit an undoable board update.
   * @param times - Ordered timestamps.
   * @param focus - Optional marker to select.
   * @returns Nothing.
   */
  function commit(times: number[], focus?: number) {
    const markers = sortedMarkers(times, duration.value)
    if (focus !== undefined) {
      selected.value = focus
      jump(focus)
    } else selected.value = undefined
    if (markers.length === marks.value.length && markers.every((m, i) => marks.value[i] === m)) return
    emit('update', { ...props.board, track: { ...props.board.track!, markers } })
  }
  /**
   * Clear the tentative marker and pan gestures.
   * @returns Nothing.
   */
  function cancelDrag() {
    panning.value = undefined
    drag.value = undefined
  }
  /**
   * Commit the final gesture position.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function finish(e: PointerEvent) {
    if (panning.value?.id === e.pointerId) {
      move(e)
      panning.value = undefined
      const box = wave.value!.getBoundingClientRect()
      if (e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right)
        pointer.value = undefined
      return
    }
    const d = drag.value
    if (!d || e.pointerId !== d.id) return
    move(e)
    drag.value = undefined
    const rest = marks.value.filter((t) => t !== d.original)
    if (rest.includes(d.current)) {
      selected.value = d.original
      return
    }
    commit([...rest, d.current], d.current)
  }
  /**
   * Delete the selected beat.
   * @returns Nothing.
   */
  function remove() {
    if (selected.value !== undefined) commit(marks.value.filter((m) => m !== selected.value))
  }
  /**
   * Move the selected marker by a time offset.
   * @param delta - Signed seconds.
   * @returns Nothing.
   */
  function nudge(delta: number) {
    const old = selected.value
    pointer.value = undefined
    if (old === undefined) {
      jump(round(time.value + delta))
      return
    }
    const next = round(old + delta)
    if (next > 0 && next < duration.value && !marks.value.includes(next))
      commit(
        marks.value.map((t) => (t === old ? next : t)),
        next,
      )
  }
  /**
   * Cancel the active gesture before stepping history.
   * @param redo - True to redo instead of undo.
   * @returns Nothing.
   */
  function history(redo: boolean) {
    pause()
    drag.value = undefined
    selected.value = undefined
    emit('undo', redo)
  }
  return { commit, cancelDrag, history, nudge, remove, press, move, finish, nearest, displayed }
}
