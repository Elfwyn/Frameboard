import { tr, errorText } from '@/app/i18n'
import { computed, inject, onUnmounted, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { Notify } from 'quasar'
import { type Board } from '@/project/model'
import { clamp } from '@/project/timeline/motion'
import { timeline } from '@/project/timeline/time'

import { useTracks } from '@/media/audio/tracks'

// One transport owns both the paper cursor and the preview. Changing rows never restarts audio.
/**
 * Coordinate soundtrack playback and preview timing.
 * @param board - Reactive storyboard.
 * @param preview - Whether preview limits playback to the cut.
 * @returns A shared transport controller.
 */
function createTransport(board: Ref<Board>, preview: Ref<boolean>) {
  const timing = computed(() => timeline(board.value))
  const time = ref(0),
    playing = ref(false)
  const { loading, failure, peaks, length, importTrack, audioBuffer } = useTracks(board, time, pause)
  const total = computed(() =>
    preview.value ? timing.value.total : Math.max(timing.value.total, length.value),
  )
  const index = computed(() => {
    const shots = timing.value.shots
    if (time.value >= timing.value.total && timing.value.total < total.value) return shots.length
    return shots.findLastIndex((s) => s.start <= time.value)
  })
  let context: AudioContext | undefined, source: AudioBufferSourceNode | undefined
  let frame = 0,
    fallback = 0,
    version = 0
  const desktop = isTauri()

  /**
   * Stop playback and cancel pending ticks.
   * @returns Nothing.
   */
  function pause() {
    version++
    cancelAnimationFrame(frame)
    window.clearTimeout(fallback)
    if (playing.value && desktop && length.value) void invoke('stop_audio', { unload: false })
    if (source) {
      source.stop()
      source.disconnect()
      source = undefined
    }
    playing.value = false
  }

  /**
   * Start at a position and optionally stop or rewind after auditioning.
   * @param position - Start in seconds.
   * @param until - Stop in seconds.
   * @param returnTo - Optional return position.
   * @returns A promise that resolves on completion.
   */
  async function play(position = time.value, until = total.value, returnTo?: number) {
    if (loading.value || total.value <= 0) return
    pause()
    const token = version
    const start = position >= total.value ? 0 : Math.max(0, position)
    time.value = start
    playing.value = true
    const stop = Math.min(until, total.value)
    const audioEnd = Math.min(length.value, stop)
    let sound = start < audioEnd
    let origin = performance.now() / 1000 - start
    /**
     * Stop playback and notify the user of a clock or device error.
     * @param e - Playback failure.
     * @returns Nothing.
     */
    function fail(e: unknown) {
      if (version !== token) return
      pause()
      Notify.create({ type: 'negative', message: tr('playFailed') + ' ' + errorText(e) })
    }
    // A visible WebKit window can stop receiving animation frames. Use one
    // outstanding callback, and always sample the actual audio playhead.
    /**
     * Request the next clock sample with a desktop timeout fallback.
     * @returns Nothing.
     */
    function schedule() {
      /**
       * Consume the first scheduled callback for this playback session.
       * @returns Nothing.
       */
      const run = () => {
        if (version !== token) return
        cancelAnimationFrame(frame)
        window.clearTimeout(fallback)
        void tick()
      }
      frame = requestAnimationFrame(run)
      if (desktop) fallback = window.setTimeout(run, 34)
    }
    /**
     * Advance playback using the active clock.
     * @returns A promise that resolves on completion.
     */
    async function tick() {
      if (version !== token) return
      try {
        let now: number
        if (sound) {
          if (desktop) {
            const pos = await invoke<number | null>('audio_position')
            if (version !== token) return
            if (pos === null) throw Error(tr('disconnected'))
            now = pos
          } else now = context!.currentTime - origin
          if (now >= audioEnd) {
            sound = false
            origin = performance.now() / 1000 - audioEnd
          }
        } else now = performance.now() / 1000 - origin
        time.value = Math.min(stop, Math.max(time.value, now))
        if (time.value >= stop) {
          pause()
          if (returnTo !== undefined) time.value = returnTo
          return
        }
        schedule()
      } catch (e) {
        fail(e)
      }
    }
    try {
      if (sound) {
        if (desktop) await invoke('start_audio', { start, end: audioEnd })
        else {
          context ??= new AudioContext()
          await context.resume()
          if (token !== version) return
          source = context.createBufferSource()
          source.buffer = audioBuffer()!
          source.connect(context.destination)
          origin = context.currentTime - start
          source.start(0, start, audioEnd - start)
        }
      }
      if (token === version) schedule()
    } catch (e) {
      fail(e)
    }
  }
  /**
   * Play or pause the shared transport.
   * @returns Nothing.
   */
  function toggle() {
    if (playing.value) pause()
    else void play()
  }
  /**
   * Move the playhead within the available duration.
   * @param t - Elapsed time in seconds.
   * @returns Nothing.
   */
  function seek(t: number) {
    const value = clamp(t, 0, total.value)
    if (playing.value && value < total.value) void play(value)
    else {
      pause()
      time.value = value
    }
  }

  watch(
    () => timing.value.total,
    () => {
      pause()
      time.value = Math.min(time.value, total.value)
    },
  )
  onUnmounted(() => {
    pause()
    void context?.close()
  })
  return {
    timing,
    time,
    index,
    total,
    playing,
    loading,
    length,
    peaks,
    failure,
    importTrack,
    seek,
    toggle,
    play,
    pause,
  }
}

type Transport = ReturnType<typeof createTransport>
const key: InjectionKey<Transport> = Symbol('transport')
/**
 * Create and provide a component-scoped playback clock.
 * @param board - Reactive storyboard.
 * @param preview - Reactive preview flag.
 * @returns The provided transport.
 */
export function provideTransport(board: Ref<Board>, preview: Ref<boolean>) {
  const transport = createTransport(board, preview)
  provide(key, transport)
  return transport
}
/**
 * Access the nearest shared playback clock.
 * @returns The injected transport.
 */
export function useTransport() {
  return inject(key)!
}
