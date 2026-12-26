import { useBeatGrid } from './beats/useBeatGrid'
import { computed, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useTransport } from '../transport'
import { clamp } from '@/project/timeline/motion'
import { ticks } from '@/project/timeline/rhythm'
import type { Bindings } from './bindings'
/**
 * Map waveform positions to transport time and beat proposals.
 * @param dependencies - Track data, rhythm view options and update callbacks.
 * @returns Timeline viewport, playback and analysis state.
 */
export function useWaveNavigation(dependencies: Bindings) {
  const { props } = dependencies
  const { time, playing, length, peaks, timing, play, pause, seek } = useTransport()
  const $q = useQuasar()
  const root = ref<HTMLElement>(),
    wave = ref<HTMLElement>()
  const duration = computed(() => ticks(length.value) / 100)
  const marks = computed(() => props.board.track?.markers ?? [])
  const selected = ref<number>()
  const pointer = ref<number>()
  const zoom = ref(Math.max(1, Math.floor(duration.value / 22))),
    left = ref(0)
  const maxZoom = computed(() => Math.max(1, duration.value / 0.5))
  const span = computed(() => duration.value / zoom.value)
  const right = computed(() => left.value + span.value)
  const width = ref(1000)
  /**
   * Test a timestamp against the current window.
   * @param t - Elapsed time in seconds.
   * @returns Whether the timestamp is on screen.
   */
  const visible = (t: number) => t >= left.value - 1e-6 && t <= right.value + 1e-6
  /**
   * Position a time within the visible waveform.
   * @param t - Elapsed time in seconds.
   * @returns A CSS percentage.
   */
  const pct = (t: number) => (100 * (t - left.value)) / span.value + '%'
  /**
   * Quantize to the timeline grid.
   * @param t - Elapsed time in seconds.
   * @returns Seconds rounded to hundredths.
   */
  const round = (t: number) => ticks(t) / 100
  /**
   * Measure horizontal position inside an element.
   * @param e - Originating user interface event.
   * @param el - Reference element.
   * @returns A bounded fraction.
   */
  const fraction = (e: MouseEvent, el: HTMLElement) => {
    const box = el.getBoundingClientRect()
    return clamp((e.clientX - box.left) / box.width, 0, 1)
  }
  /**
   * Map pointer position to waveform time.
   * @param e - Originating user interface event.
   * @returns The rounded timestamp.
   */
  const at = (e: MouseEvent) => round(left.value + span.value * fraction(e, wave.value!))
  const cursor = computed(() => pointer.value ?? selected.value ?? Math.min(duration.value, time.value))
  /**
   * Scroll the visible waveform.
   * @param t - Desired left edge in seconds.
   * @returns Nothing.
   */
  function pan(t: number) {
    left.value = clamp(t, 0, Math.max(0, duration.value - span.value))
  }
  /**
   * Scale the visible range around a fixed time.
   * @param factor - Relative scale.
   * @param origin - Anchor time in seconds.
   * @returns Nothing.
   */
  function changeZoom(factor: number, origin = cursor.value) {
    const focus = visible(origin) ? origin : left.value + span.value / 2
    const ratio = (focus - left.value) / span.value
    zoom.value = clamp(zoom.value * factor, 1, maxZoom.value)
    pan(focus - span.value * ratio)
  }
  /**
   * Navigate or zoom the waveform from wheel input.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function wheel(e: WheelEvent) {
    if (drag.value || panning.value) return
    const delta = e.deltaMode ? e.deltaY * 32 : e.deltaY
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(delta))
      pan(left.value + ((e.deltaX || delta) * span.value) / width.value)
    else
      changeZoom(
        Math.exp(clamp(-delta * 0.0035, -1, 1)),
        left.value + span.value * fraction(e, wave.value!),
      )
    pointer.value = at(e)
  }
  /**
   * Seek and reveal a timeline position.
   * @param t - Elapsed time in seconds.
   * @returns Nothing.
   */
  function jump(t: number) {
    pause()
    seek(clamp(t, 0, length.value))
    if (!visible(t)) pan(t - span.value / 2)
  }
  /**
   * Start or pause rhythm playback.
   * @returns Nothing.
   */
  function toggle() {
    if (playing.value) pause()
    else {
      const start = time.value >= length.value - 0.005 ? 0 : time.value
      if (!visible(start)) pan(start - span.value / 4)
      void play(start, length.value)
    }
  }
  const sampling = ref(false)
  /**
   * Play a short sample around the cursor.
   * @returns Nothing.
   */
  function audition() {
    const target = cursor.value
    sampling.value = true
    void play(Math.max(0, target - 0.75), Math.min(length.value, target + 0.75), target)
  }
  watch(playing, (v) => {
    if (!v) sampling.value = false
  })
  watch(time, (t) => {
    if (playing.value && !sampling.value && !panning.value && !visible(t)) pan(t - span.value * 0.12)
  })
  const ruler = computed(() => {
    const min = (span.value * 96) / width.value
    const step =
      [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200, 1800].find(
        (n) => n >= min,
      ) ?? 3600
    const list: number[] = []
    for (let i = Math.ceil(left.value / step); i * step <= right.value; i++) list.push(round(i * step))
    return list
  })
  const strips = computed(() =>
    timing.value.shots
      .map((s, i) => ({ ...s, i }))
      .filter((s) => s.end > left.value && s.start < right.value),
  )
  /**
   * Measure the visible share of a scene.
   * @param s - Scene time bounds.
   * @returns The overlap duration divided by the visible time span.
   */
  const stripWidth = (s: { start: number; end: number }) =>
    (Math.min(right.value, s.end) - Math.max(left.value, s.start)) / span.value
  let overviewGrab = 0
  /**
   * Move the visible window using the overview.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function navigate(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement
    const t = fraction(e, el) * duration.value
    if (e.type === 'pointerdown') {
      if (e.button === 2) {
        selected.value = undefined
        jump(round(t))
        return
      }
      if (e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      overviewGrab = visible(t) ? t - left.value : span.value / 2
    }
    if (el.hasPointerCapture(e.pointerId)) pan(t - overviewGrab)
  }
  const panning = ref<{ id: number; x: number; origin: number }>()
  const drag = ref<{ id: number; start: number; original: number; current: number }>()
  const { analysis, suggest, bpm, stride, anchor, nearCuts, candidates, showSuggestions } = useBeatGrid(
    props,
    peaks,
    duration,
    marks,
  )
  return {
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
    time,
    suggest,
    timing,
    $q,
    playing,
    toggle,
    audition,
    root,
    zoom,
    changeZoom,
    maxZoom,
    navigate,
    wheel,
    ruler,
    pct,
    strips,
    stripWidth,
    showSuggestions,
    analysis,
    bpm,
    stride,
    anchor,
    nearCuts,
  }
}
