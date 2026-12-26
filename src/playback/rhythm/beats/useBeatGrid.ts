import { computed, ref, type ComputedRef } from 'vue'
import { useTransport } from '@/playback/transport'
import { analyseBeats, suggestBeats } from '@/media/audio/beats'
import { alignCuts, ticks } from '@/project/timeline/rhythm'
import type { Bindings } from '../bindings'
/**
 * Derive tempo estimates and candidate markers.
 * @param props - Rhythm view options.
 * @param peaks - Audio sample peaks.
 * @param duration - Track length in seconds.
 * @param marks - Existing beats.
 * @returns Tempo estimates and candidate markers.
 */
export function useBeatGrid(
  props: Bindings['props'],
  peaks: ReturnType<typeof useTransport>['peaks'],
  duration: ComputedRef<number>,
  marks: ComputedRef<number[]>,
) {
  const analysis = computed(() => analyseBeats(peaks.value!))
  const suggest = ref(false)
  const bpm = ref(0),
    stride = ref(4)
  const anchor = ref<number>()
  /**
   * Initialize the beat proposal controls.
   * @returns Nothing.
   */
  function showSuggestions() {
    if (!bpm.value) bpm.value = analysis.value.bpm
    suggest.value = !suggest.value
  }
  const proposals = computed(() =>
    suggest.value
      ? suggestBeats(analysis.value.attacks, bpm.value, stride.value, anchor.value).filter(
          (t) => t < duration.value,
        )
      : [],
  )
  const nearCuts = ref(false)
  const candidates = computed(() => {
    const blocked = new Set(marks.value.flatMap((t) => [ticks(t) - 1, ticks(t), ticks(t) + 1]))
    const source = nearCuts.value ? alignCuts(props.board, proposals.value).matched : proposals.value
    return source.filter((t) => !blocked.has(ticks(t)))
  })
  return { analysis, suggest, bpm, stride, anchor, nearCuts, candidates, showSuggestions }
}
