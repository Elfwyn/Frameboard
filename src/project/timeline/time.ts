import { computed } from 'vue'
import { language } from '@/app/i18n'
import type { Board } from '../model'

// Use whole hundredths when adding shots. Durations remain readable seconds in JSON.
/**
 * Accumulate scene durations on the hundredth-second grid.
 * @param board - Current storyboard.
 * @returns Shot boundaries and total duration.
 */
export function timeline(board: Board) {
  let ticks = Math.round(board.offset * 100)
  const shots = board.scenes.map((s) => {
    const start = ticks / 100
    ticks += Math.round(s.duration * 100)
    return { id: s.id, start, end: ticks / 100 }
  })
  return { shots, total: ticks / 100 }
}
/**
 * Create a reactive locale-aware number formatter.
 * @param minimumFractionDigits - Minimum decimal places.
 * @returns The computed formatter.
 */
const formatter = (minimumFractionDigits: number) =>
  computed(
    () =>
      new Intl.NumberFormat(language.value, {
        minimumFractionDigits,
        maximumFractionDigits: 2,
        useGrouping: false,
      }),
  )
const fixed = formatter(2)
const compact = formatter(0)
/**
 * Format seconds at fixed precision.
 * @param n - Seconds.
 * @returns Localized text with two decimal places.
 */
export const seconds = (n: number) => fixed.value.format(n)
/**
 * Format seconds without unnecessary trailing zeroes.
 * @param n - Seconds.
 * @returns Compact duration text.
 */
export const durationText = (n: number) => compact.value.format(n)
/**
 * Format a timeline timestamp.
 * @param n - Seconds.
 * @returns Minutes, seconds and optional hundredths.
 */
export function stamp(n: number) {
  const ticks = Math.round(n * 100)
  return (
    [Math.floor(ticks / 6000), Math.floor(ticks / 100) % 60]
      .map((v) => String(v).padStart(2, '0'))
      .join(':') + (ticks % 100 ? seconds((ticks % 100) / 100).slice(1) : '')
  )
}
/**
 * Parse seconds or a minute and second timestamp.
 * @param raw - Serialized input.
 * @returns Seconds rounded to hundredths or NaN.
 */
export function readSeconds(raw: string) {
  const v = raw.trim().replace(/\s*s$/i, '').replace(',', '.')
  const match = /^(?:(\d+):)?(\d+(?:\.\d{1,2})?)$/.exec(v)
  return match ? Math.round((Number(match[1] || 0) * 60 + Number(match[2])) * 100) / 100 : NaN
}
