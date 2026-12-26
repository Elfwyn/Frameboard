import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { number } from '@/project/model'
import { clamp } from '@/project/timeline/motion'
import { useTransport } from '@/playback/transport'
import type { Bindings } from './bindings'
/**
 * Track visible thumbnails and the centered scene.
 * @param dependencies - Scene sequence, current selection and rail event callbacks.
 * @returns Rail viewport state and navigation actions.
 */
export function useRailWindow(dependencies: Bindings) {
  const { props, emit } = dependencies
  const drag = { capture: undefined as number | undefined }
  const { timing, seek, playing, index: soundIndex } = useTransport()
  const count = computed(() => props.scenes.length)
  const list = ref<HTMLElement>()
  const input = ref<HTMLInputElement>()
  const height = ref(0)
  const capacity = ref(1)
  const first = ref(0)
  const current = ref(0)
  const hover = ref(-1)
  const previewY = ref(0)
  const target = ref<number>()
  const last = computed(() => Math.max(0, count.value - capacity.value))
  const tiles = computed(() => props.scenes.slice(first.value, first.value + capacity.value))
  const enlarged = computed(() => props.scenes[hover.value])
  const slots = computed(() => Math.min(count.value, Math.max(1, Math.floor(height.value / 6))))
  const samples = computed(() =>
    Array.from(
      { length: slots.value },
      (_, k) => props.scenes[Math.round((k * (count.value - 1)) / Math.max(1, slots.value - 1))],
    ),
  )
  const tileHeight = computed(() => height.value / capacity.value)
  /**
   * Check the visible thumbnail range.
   * @param i - Zero-based scene index.
   * @returns Whether the row is visible.
   */
  const visible = (i: number) => i >= first.value && i < first.value + capacity.value
  /**
   * Clamp a requested scene index.
   * @param i - Zero-based scene index.
   * @returns The closest valid index.
   */
  const bound = (i: number) => clamp(i, 0, count.value - 1)
  /**
   * Find the sheet element for a scene.
   * @param i - Zero-based scene index.
   * @returns The row element if mounted.
   */
  const row = (i: number) => document.getElementById('row-' + props.scenes[i]?.id)
  let frame = 0
  let observer: ResizeObserver
  let marked: HTMLElement | null = null
  let flashTimer = 0
  /**
   * Center the visible range on a scene.
   * @param i - Zero-based scene index.
   * @returns Nothing.
   */
  function center(i: number) {
    first.value = clamp(i - Math.floor(capacity.value / 2), 0, last.value)
  }
  // Rows have different heights. Locate the row at the centre of the viewport
  // without measuring every drawing on every scroll event.
  /**
   * Locate the row at the center of the viewport.
   * @returns Nothing.
   */
  function update() {
    frame = 0
    if (!count.value || drag.capture !== undefined) return
    const middle = window.innerHeight / 2
    let low = 0,
      high = count.value - 1
    while (low < high) {
      const mid = Math.floor((high + low) / 2)
      if ((row(mid)?.getBoundingClientRect().bottom ?? Infinity) <= middle) low = mid + 1
      else high = mid
    }
    if (target.value !== undefined) {
      const box = row(target.value)?.getBoundingClientRect()
      if (!box || box.bottom < 55 || box.top > window.innerHeight) target.value = undefined
    }
    current.value =
      target.value ??
      (window.scrollY <= 1
        ? 0
        : window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1
          ? count.value - 1
          : low)
    if (hover.value < 0 && !visible(current.value)) center(current.value)
  }
  /**
   * Coalesce rail updates into one animation frame.
   * @returns Nothing.
   */
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  /**
   * Measure the rail and recalculate thumbnail capacity.
   * @returns Nothing.
   */
  function resize() {
    const box = list.value!.getBoundingClientRect()
    if (!box.height) return
    const fit = Math.max(1, Math.floor(box.height / ((box.width * 9) / 16 + 5)))
    if (height.value === box.height && capacity.value === fit) {
      schedule()
      return
    }
    height.value = box.height
    capacity.value = fit
    first.value = Math.min(first.value, last.value)
    hover.value = -1
    schedule()
  }
  /**
   * Enlarge a scene at the pointer position.
   * @param i - Zero-based scene index.
   * @param y - Optional vertical screen position.
   * @returns Nothing.
   */
  function peek(i: number, y?: number) {
    hover.value = bound(i)
    previewY.value =
      y ?? list.value!.getBoundingClientRect().top + (hover.value - first.value + 0.5) * tileHeight.value
  }
  /**
   * Close the enlarged rail preview.
   * @returns Nothing.
   */
  function hide() {
    if (drag.capture === undefined) {
      hover.value = -1
      if (!visible(current.value)) center(current.value)
    }
  }
  /**
   * Remove the temporary row highlight and its timer.
   * @returns Nothing.
   */
  function clearFlash() {
    window.clearTimeout(flashTimer)
    marked?.classList.remove('jumped')
    marked = null
  }
  /**
   * Navigate to a scene and briefly highlight it.
   * @param i - Zero-based scene index.
   * @returns Nothing.
   */
  function jump(i: number) {
    i = bound(i)
    const el = row(i)
    if (!el) return
    emit('jump', i)
    target.value = current.value = i
    if (!visible(i)) center(i)
    seek(timing.value.shots[i].start)
    if (i === 0) window.scrollTo({ top: 0, behavior: 'instant' })
    else el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    clearFlash()
    marked = el
    el.classList.add('jumped')
    flashTimer = window.setTimeout(clearFlash, 1100)
  }
  /**
   * Reset the numeric scene selector.
   * @returns Nothing.
   */
  function resetNumber() {
    if (input.value) input.value.value = number(current.value)
  }
  /**
   * Navigate to the requested one-based scene number.
   * @returns Nothing.
   */
  function byNumber() {
    const el = input.value!
    if (el.value.trim() && Number.isInteger(Number(el.value))) jump(Number(el.value) - 1)
    el.blur()
  }
  watch(
    () => props.scenes.map((s) => s.id).join('/'),
    () => {
      target.value = undefined
      hover.value = -1
      first.value = Math.min(first.value, last.value)
      current.value = bound(current.value)
      schedule()
    },
    { flush: 'post' },
  )
  watch([playing, soundIndex], ([isPlaying, i]) => {
    if (isPlaying && i >= 0 && i < count.value) {
      target.value = i
      schedule()
    }
  })
  onMounted(() => {
    observer = new ResizeObserver(resize)
    observer.observe(list.value!)
    const sheet = document.querySelector('.sheet-inner')
    if (sheet) observer.observe(sheet)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('blur', hide)
    resize()
  })
  onUnmounted(() => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('blur', hide)
    clearFlash()
  })
  return {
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
    input,
    byNumber,
    resetNumber,
    tiles,
    tileHeight,
    samples,
    enlarged,
    previewY,
    timing,
  }
}
