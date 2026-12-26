import { useChapters } from './useChapters'
import { helpTopic } from '@/handbook/help'
import { control } from '@/api/session'
import { inject, computed, watch, ref, shallowRef, reactive } from 'vue'
import { errorText } from '@/app/i18n'
import { timecode, frames, indexAt } from '../decode'
import { type FrameIndex } from '../credits'
import { clamp } from '@/project/timeline/motion'
import { useClipPlayback } from './clipPlayback'
import type { Bindings } from './bindings'
/**
 * Coordinate chapter selection, seeking and frame decoding.
 * @param dependencies - Selected video and preview component bindings.
 * @returns Scrubber state and playback actions.
 */
export function useScrubPlayback(dependencies: Bindings) {
  const { props } = dependencies
  const lifecycle = { disposed: false }
  const api = inject(control, null)
  const source = shallowRef<FrameIndex>({
    times: new Float64Array(0),
    offset: 0,
    chapters: [],
    transport: false,
  })
  const times = computed(() => source.value.times)
  const lastPreview = ref('')
  const last = computed(() => times.value.length - 1)
  const end = computed(() => times.value[last.value] || 0)
  const current = ref(0)
  const us = computed(() => times.value[current.value] || 0)
  const { chapters, activeChapter, chapterName, chapterSelect, chapterOptions, jumpChapter } =
    useChapters(source, current, move)
  const cache = reactive(new Map<number, string>())
  const strip = computed(() => Array.from({ length: 9 }, (_, i) => current.value + i - 4))
  const captured = computed(() => {
    const set = new Set<number>()
    for (const { video: v } of props.items) {
      if (
        v &&
        v.file === props.clip.file &&
        v.bytes === props.clip.bytes &&
        (!v.relative || !props.clip.relative || v.relative === props.clip.relative) &&
        times.value[v.frame - 1] === v.timeUs
      )
        set.add(v.frame - 1)
    }
    return set
  })
  const saved = computed(() => captured.value.has(current.value))
  const saving = ref(false)
  const failed = ref('')
  const dragging = ref(false)
  const hover = ref<number>()
  const busy = ref(false)
  let revision = 0
  const { playing, buffering, pause, play } = useClipPlayback(
    props.clip.token,
    source,
    current,
    cache,
    failed,
  )
  watch(helpTopic, (topic) => {
    if (topic && playing.value) togglePlayback()
  })
  /**
   * Pause or resume playback from the current frame.
   * @returns Nothing.
   */
  function togglePlayback() {
    if (playing.value) {
      pause()
      void update()
      return
    }
    if (saving.value || !cache.has(current.value)) return
    revision++
    play()
  }
  // Coalesce timeline drags. A short region around the resting point stays decoded
  // so stepping back and forth across a cut needs no additional disk access.
  /**
   * Fetch the current frame and neighboring previews.
   * @returns A promise that resolves on completion.
   */
  async function update() {
    revision++
    if (busy.value || lifecycle.disposed || !times.value.length) return
    busy.value = true
    try {
      while (!lifecycle.disposed && !playing.value) {
        const target = current.value
        const version = revision
        const fast = dragging.value
        const start = fast ? target : Math.max(0, target - 7)
        const length = fast ? 1 : Math.min(15, last.value - start + 1)
        if (
          cache.has(target) &&
          (fast || strip.value.every((i) => i < 0 || i > last.value || cache.has(i)))
        )
          break
        try {
          const batch = await frames(props.clip.token, source.value, start, length)
          if (lifecycle.disposed || playing.value) return
          if (batch.has(target) && !cache.has(current.value)) lastPreview.value = batch.get(target)!
          for (const [index, url] of batch) cache.set(index, url)
          for (const index of cache.keys()) if (Math.abs(index - current.value) > 22) cache.delete(index)
          if (version === revision && !cache.has(target)) throw Error('ERR:videoIndex')
        } catch (e) {
          if (!lifecycle.disposed && version === revision) failed.value = errorText(e)
        }
        if (version === revision) break
      }
    } finally {
      busy.value = false
    }
  }
  /**
   * Select a frame within the clip bounds.
   * @param i - Frame index.
   * @returns Nothing.
   */
  function move(i: number) {
    if (last.value < 0 || !Number.isFinite(i)) return
    pause()
    failed.value = ''
    if (cache.has(current.value)) lastPreview.value = cache.get(current.value)!
    current.value = clamp(Math.round(i), 0, last.value)
    void update()
  }
  /**
   * Move relative to the selected frame.
   * @param n - Signed frame count.
   * @returns Nothing.
   */
  function step(n: number) {
    move(current.value + n)
  }
  /**
   * Step through video frames with the wheel.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function wheel(e: WheelEvent) {
    const sign = Math.sign(e.deltaY || e.deltaX)
    if (sign) step(sign * (e.shiftKey ? 10 : 1))
  }
  /**
   * Pause before dragging the seek slider.
   * @returns Nothing.
   */
  function startDrag() {
    pause()
    dragging.value = true
  }
  /**
   * Update the frame from the slider.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function scrub(e: Event) {
    move(indexAt(times.value, (e.target as HTMLInputElement).valueAsNumber))
  }
  /**
   * End the seek gesture and refresh the preview.
   * @returns Nothing.
   */
  function finish() {
    if (!dragging.value) return
    dragging.value = false
    void update()
  }
  /**
   * Show the timestamp beneath the timeline pointer.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function trackHover(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    hover.value = clamp((e.clientX - rect.left) / rect.width, 0, 1)
  }
  /**
   * Seek by frame number or time.
   * @param e - Originating user interface event.
   * @param byTime - Whether to parse the input as time.
   * @returns Nothing.
   */
  function jump(e: Event, byTime = false) {
    const input = e.target as HTMLInputElement
    const txt = input.value.trim().replace(',', '.')
    if (byTime && /^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(txt)) {
      const seconds = txt.split(':').reduce((n, s) => n * 60 + Number(s), 0)
      move(indexAt(times.value, Math.round(seconds * 1e6)))
    } else if (!byTime && /^\d+$/.test(txt)) move(+txt - 1)
    input.value = byTime ? timecode(us.value, 6) : String(current.value + 1)
  }
  return {
    api,
    saving,
    failed,
    source,
    playing,
    pause,
    current,
    lifecycle,
    cache,
    saved,
    step,
    togglePlayback,
    jumpChapter,
    activeChapter,
    move,
    last,
    finish,
    wheel,
    lastPreview,
    buffering,
    us,
    strip,
    times,
    captured,
    chapters,
    chapterName,
    end,
    trackHover,
    hover,
    startDrag,
    scrub,
    jump,
    chapterOptions,
    chapterSelect,
  }
}
