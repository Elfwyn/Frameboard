import { tr } from '@/app/i18n'
import { type Scene } from '@/project/model'
import { durationText, seconds, readSeconds } from '@/project/timeline/time'
import type { useBoardState } from '../useBoardState'
/**
 * Validate editable scene fields and timing boundaries.
 * @param dependencies - Scene list, timing data, history and notification service.
 * @returns Field and timestamp handlers.
 */
export function useSceneTiming(dependencies: ReturnType<typeof useBoardState>) {
  const { board, scenes, timing, checkpoint, $q } = dependencies
  /**
   * Record and apply a single scene field change.
   * @param s - Scene being edited.
   * @param key - Field name.
   * @param v - New field value.
   * @returns Nothing.
   */
  function edit<K extends keyof Scene>(s: Scene, key: K, v: Scene[K]) {
    if (s[key] === v) return
    checkpoint(s.id + key)
    s[key] = v
  }
  /**
   * Parse and normalize an edited scene duration.
   * @param s - Scene being edited.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function duration(s: Scene, e: Event) {
    const input = e.target as HTMLInputElement
    const n = readSeconds(input.value)
    if (n >= 0.01 && n <= 86400) edit(s, 'duration', n)
    else $q.notify(tr('invalidDuration'))
    input.value = durationText(s.duration)
  }
  /**
   * Adjust the preceding duration or board lead-in.
   * @param i - Zero-based scene index.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function changeStart(i: number, e: Event) {
    const input = e.target as HTMLInputElement
    const n = readSeconds(input.value)
    const previous = i === 0 ? 0 : timing.value.shots[i - 1].start
    const difference = Math.round((n - previous) * 100) / 100
    if (!Number.isFinite(n) || difference < (i === 0 ? 0 : 0.01) || difference > 86400) {
      $q.notify(i === 0 ? tr('invalidStart') : tr('invalidNext', { time: seconds(previous) }))
    } else if (i > 0) edit(scenes.value[i - 1], 'duration', difference)
    else if (board.value.offset !== n) {
      checkpoint()
      board.value.offset = n
    }
    input.value = seconds(timing.value.shots[i].start)
  }
  return { edit, duration, changeStart }
}
