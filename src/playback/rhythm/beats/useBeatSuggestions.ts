import { computed } from 'vue'
import { tr } from '@/app/i18n'
import { splitScenes, generateScenes, alignCuts } from '@/project/timeline/rhythm'
import type { useBeatMarkers } from './useBeatMarkers'
import type { useWaveNavigation } from '../useWaveNavigation'
import type { Bindings } from '../bindings'
/**
 * Apply tempo suggestions and timed scene operations.
 * @param dependencies - Waveform, marker selection and tempo analysis controls.
 * @returns Proposal and cut commands.
 */
export function useBeatSuggestions(
  dependencies: ReturnType<typeof useBeatMarkers> & ReturnType<typeof useWaveNavigation> & Bindings,
) {
  const {
    commit,
    marks,
    candidates,
    suggest,
    props,
    timing,
    pause,
    $q,
    duration,
    emit,
    round,
    playing,
    time,
    pointer,
  } = dependencies
  /**
   * Add proposed beats to the marker list.
   * @returns Nothing.
   */
  function accept() {
    commit([...marks.value, ...candidates.value])
    suggest.value = false
  }
  const internal = computed(() =>
    marks.value.filter((t) => t > props.board.offset && t < timing.value.total),
  )
  const splitCount = computed(() => {
    const existing = new Set(timing.value.shots.map((s) => s.start))
    return internal.value.filter((t) => !existing.has(t)).length
  })
  const alignment = computed(() => alignCuts(props.board, marks.value))
  /**
   * Confirm a timeline change with the user.
   * @param title - Display title.
   * @param message - Confirmation message.
   * @param action - Callback after approval.
   * @returns Nothing.
   */
  function ask(title: string, message: string, action: () => void) {
    pause()
    $q.dialog({
      title,
      message,
      cancel: { label: tr('cancel'), flat: true, noCaps: true },
      ok: { label: title, unelevated: true, noCaps: true },
    }).onOk(action)
  }
  /**
   * Apply the chosen scene cutting strategy.
   * @param mode - Selected mode.
   * @returns Nothing.
   */
  function apply(mode: 'splitAtMarks' | 'alignMarks' | 'makeScenes') {
    const count =
      mode === 'splitAtMarks'
        ? splitCount.value
        : mode === 'alignMarks'
          ? alignment.value.changed
          : marks.value.length + 1
    const hint =
      mode === 'splitAtMarks'
        ? 'splitExplain'
        : mode === 'alignMarks'
          ? 'alignExplain'
          : 'generateExplain'
    ask(tr(mode), tr(hint, { count: String(count) }), () => {
      const b = props.board
      const scenes =
        mode === 'makeScenes'
          ? generateScenes(marks.value, duration.value)
          : mode === 'alignMarks'
            ? alignment.value.scenes
            : splitScenes(b, marks.value)
      emit('update', { ...b, scenes, offset: mode === 'makeScenes' ? 0 : b.offset })
      $q.notify({ message: tr('rhythmDone', { count: String(scenes.length) }), timeout: 1800 })
    })
  }
  /**
   * Insert a marker at the active cursor.
   * @returns Nothing.
   */
  function addBeat() {
    const t = round(playing.value ? time.value : (pointer.value ?? time.value))
    if (t > 0 && t < duration.value) commit([...marks.value, t], playing.value ? undefined : t)
  }
  return { addBeat, ask, accept, apply, alignment, splitCount }
}
