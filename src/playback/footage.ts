import { transitionTime } from '@/project/timeline/motion'
import { computed, ref, shallowRef, watch, onUnmounted, type ComputedRef } from 'vue'
import { videoTracks } from '@/project/timeline/cutPlan'
import type { Board } from '@/project/model'
import { useTransport } from './transport'
import { desktop, indexAt } from '@/media/video/decode'

import { useFrameCache, batchSize, type FileSession } from '@/media/video/frameCache'
// The transport is the single clock. Every active slot is sampled at the same
// instant, even for several marks from one file or two overlapping scenes.
/**
 * Synchronize original video frames with storyboard playback.
 * @param board - Current storyboard.
 * @param current - Active scene index.
 * @returns Frame slots, availability and playback controls.
 */
export function useFootage(board: Board, current: ComputedRef<number>) {
  const transport = useTransport()
  const { time, playing, timing } = transport
  const tracks = videoTracks(board)
  const available = tracks.some((t) => t.length)
  const enabled = ref(false)
  const filePicker = ref<HTMLInputElement>()
  const framesByScene = shallowRef(new Map<string, string[]>())
  const warning = ref('')
  const buffering = ref(false)
  const resume = ref(false)
  const running = computed(() => playing.value || resume.value)
  const { open, chunk, revision, cache, failed, reset, setFiles } = useFrameCache(enabled)
  /**
   * Request missing frames and resume when all visible slots are ready.
   * @returns Nothing.
   */
  function refresh() {
    if (!enabled.value) return
    const wanted = new Set<string>()
    const out = new Map<string, string[]>()
    const missing = new Set<string>()
    let wait = false
    const ahead: { session: FileSession; first: number }[] = []
    const now = time.value
    for (const i of [current.value, current.value + 1]) {
      const scene = board.scenes[i]
      if (!scene) break
      const shot = timing.value.shots[i]
      const previous = board.scenes[i - 1]
      const head = previous && previous.transition !== 'Schnitt' ? transitionTime(previous) : 0
      const slots: string[] = []
      out.set(scene.id, slots)
      for (const { slot, source, from, to } of tracks[i]) {
        const start = shot.start + from * scene.duration
        const end = shot.start + to * scene.duration
        const visibleFrom = from === 0 ? start - head : start
        if (now < visibleFrom - 0.8 || now > end || (to < 1 && now >= end)) continue
        const visible = now >= visibleFrom
        const session = open(source)
        const index = session.index
        if (session.failed || (index && index.times[source.frame - 1] !== source.timeUs)) {
          if (visible) missing.add(source.file)
          continue
        }
        if (!index) {
          if (visible) wait = true
          continue
        }
        // Use preceding source material during an incoming dissolve. Hold the
        // first or last image if the source cannot cover the full interval.
        const origin = source.timeUs + (source.offsetUs ?? 0)
        const pts = origin + Math.round((Math.max(now, visibleFrom) - start) * 1e6)
        const n = indexAt(index.times, pts)
        const first = Math.floor(n / batchSize) * batchSize
        const id = session.token + ':' + first
        const data = chunk(session, first, wanted)
        if (visible) {
          const frame = data?.get(n)
          if (frame) slots[slot] = frame
          else if (data || failed.has(id)) missing.add(source.file)
          else wait = true
        }
        const next = first + batchSize
        if (next < index.times.length && index.times[next] < origin + (end - start) * 1e6)
          ahead.push({ session, first: next })
      }
    }
    for (const { session, first } of ahead) chunk(session, first, wanted)
    for (const id of cache.keys()) if (!wanted.has(id)) cache.delete(id)
    buffering.value = wait
    warning.value = Array.from(missing).join(', ')
    if (wait) {
      if (playing.value) {
        resume.value = true
        transport.pause()
      }
      return
    }
    framesByScene.value = out
    if (resume.value) {
      resume.value = false
      if (now < transport.total.value) void transport.play(now)
    }
  }
  watch([time, playing, revision, enabled], refresh)
  /**
   * Toggle playback or the pending resume flag while buffering.
   * @returns Nothing.
   */
  function toggle() {
    if (buffering.value) {
      resume.value = !resume.value
      return
    }
    transport.toggle()
  }
  /**
   * Move the playhead within the available duration.
   * @param t - Elapsed time in seconds.
   * @returns Nothing.
   */
  function seek(t: number) {
    transport.seek(t)
    if (t >= transport.total.value) resume.value = false
  }
  /**
   * Release video sessions and reset original footage display.
   * @returns Nothing.
   */
  function clear() {
    reset()
    enabled.value = false
    buffering.value = false
    warning.value = ''
    resume.value = false
    framesByScene.value = new Map()
  }
  /**
   * Enable original frames at the active scene start.
   * @returns Nothing.
   */
  function activate() {
    // Show the actual marked frame first, even if the sketch preview already ran ahead.
    transport.pause()
    transport.seek(timing.value.shots[current.value].start)
    resume.value = true
    enabled.value = true
  }
  let beforePicker = false
  /**
   * Switch between drawings and approved source footage.
   * @returns Nothing.
   */
  function switchMode() {
    if (enabled.value) {
      const restart = resume.value
      clear()
      if (restart) void transport.play()
    } else if (desktop) activate()
    else {
      beforePicker = playing.value
      transport.pause()
      filePicker.value?.click()
    }
  }
  /**
   * Use selected browser files or resume after cancellation.
   * @returns Nothing.
   */
  function picked() {
    const picker = filePicker.value!
    const files = Array.from(picker.files || [])
    setFiles(files)
    picker.value = ''
    if (files.length) activate()
    else if (beforePicker) void transport.play()
  }
  onUnmounted(clear)
  return {
    available,
    enabled,
    filePicker,
    picked,
    framesByScene,
    switchMode,
    buffering,
    running,
    warning,
    seek,
    toggle,
  }
}
