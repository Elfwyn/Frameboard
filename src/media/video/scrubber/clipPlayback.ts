import { onUnmounted, ref, type Ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { desktop, frames, inspect, indexAt, clipSound } from '../decode'
import { errorText } from '@/app/i18n'

// The preview advances the same selection used for frame capture. Only display
// frames are prefetched, full-resolution PNG export still uses the original file.
/**
 * Coordinate frame prefetch and optional source audio.
 * @param token - Video session identifier.
 * @param source - Reactive presentation index.
 * @param current - Selected frame reference.
 * @param cache - Decoded frames by index.
 * @param failed - Error message reference.
 * @returns Preview state and playback controls.
 */
export function useClipPlayback(
  token: string,
  source: Ref<Awaited<ReturnType<typeof inspect>>>,
  current: Ref<number>,
  cache: Map<number, string>,
  failed: Ref<string>,
) {
  const playing = ref(false)
  const buffering = ref(false)
  let session = 0
  let timer: number | undefined
  let audio: AudioContext | undefined
  const sounds = new Set<AudioBufferSourceNode>()
  let output = ''
  /**
   * Stop native and browser clip audio.
   * @returns Nothing.
   */
  function silence() {
    if (output) {
      void invoke('clip_audio', { token, id: output, start: false, seek: null }).catch(() => {})
      output = ''
    }
    for (const node of sounds) {
      node.stop()
      node.disconnect()
    }
    sounds.clear()
  }
  /**
   * Stop playback and cancel pending ticks.
   * @returns Nothing.
   */
  function pause() {
    session++
    window.clearTimeout(timer)
    silence()
    buffering.value = false
    playing.value = false
  }
  /**
   * Start synchronized playback from the selected frame.
   * @returns Nothing.
   */
  function play() {
    const { times } = source.value
    const last = times.length - 1
    if (playing.value || last < 1 || current.value >= last || !cache.has(current.value)) return
    failed.value = ''
    playing.value = true
    const id = ++session
    const start = times[current.value]
    const requested = performance.now()
    let clock = requested - start / 1000
    let priming = true
    let edge = current.value
    let loading = false
    let audioTime = start
    let loadingAudio = false
    let audioVersion = 0
    if (!desktop)
      try {
        audio ??= new AudioContext()
        if (audio.state === 'suspended') void audio.resume().catch(() => {})
      } catch {
        audio = undefined
      }
    /**
     * Schedule the next segment of clip audio.
     * @param ctx - Browser audio context.
     * @returns A promise that resolves on completion.
     */
    async function loadAudio(ctx?: AudioContext) {
      const track = audioVersion
      const at = audioTime
      loadingAudio = true
      const initial = !output
      let buffer: AudioBuffer | undefined
      let queued = false
      if (desktop) {
        if (initial) output = crypto.randomUUID()
        queued = await invoke('clip_audio', { token, id: output, seek: at, start: initial }).then(
          () => true,
          () => false,
        )
      } else if (ctx) buffer = await clipSound(token, at, ctx)
      if (id !== session || track !== audioVersion) return
      loadingAudio = false
      if (priming) {
        clock = performance.now() - start / 1000
        priming = false
      }
      if (desktop) {
        audioTime = queued ? audioTime + 6e6 : Infinity
        if (queued && initial) clock = performance.now() - at / 1000
        return
      }
      if (!buffer || !ctx) {
        audioTime = Infinity
        return
      }
      audioTime += 6e6
      const delay = at / 1e6 - (performance.now() - clock) / 1000
      if (-delay >= buffer.duration) return
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(ctx.destination)
      /**
       * Release the finished audio node.
       * @returns Nothing.
       */
      node.onended = () => {
        sounds.delete(node)
        node.disconnect()
      }
      node.start(ctx.currentTime + Math.max(0, delay), Math.max(0, -delay))
      sounds.add(node)
    }
    /**
     * Request upcoming preview frames.
     * @returns A promise that resolves on completion.
     */
    async function prefetch() {
      loading = true
      const first = edge + 1
      try {
        const batch = await frames(token, source.value, first, Math.min(last - edge, 17))
        if (id !== session) return
        if (!batch.has(first)) throw Error('ERR:videoIndex')
        for (const [index, url] of batch) cache.set(index, url)
        while (cache.has(edge + 1)) edge++
      } catch (e) {
        if (id === session) {
          pause()
          failed.value = errorText(e)
        }
      } finally {
        loading = false
      }
    }
    /**
     * Advance playback using the active clock.
     * @returns Nothing.
     */
    function tick() {
      if (id !== session) return
      while (cache.has(edge + 1)) edge++
      if (!loading && edge < last && edge - current.value < 24) void prefetch()
      const now = performance.now()
      // Allow a short audio preroll without blocking a silent preview.
      if (priming) {
        clock = now - start / 1000
        if ((!audio && !desktop) || now - requested > 350) priming = false
      }
      const position = Math.max(current.value, indexAt(times, (now - clock) * 1000))
      if (position > edge) {
        if (!buffering.value) {
          buffering.value = true
          audioVersion++
          loadingAudio = false
          silence()
        }
        current.value = edge
        clock = now - times[edge] / 1000
        audioTime = times[edge]
      } else {
        if (buffering.value && edge > current.value) buffering.value = false
        current.value = position
        if (
          (audio || desktop) &&
          !loadingAudio &&
          !buffering.value &&
          audioTime <= times[last] &&
          audioTime - times[position] < 1500000
        ) {
          void loadAudio(audio)
        }
      }
      for (const i of cache.keys()) if (i < current.value - 8) cache.delete(i)
      if (current.value === last) {
        pause()
        return
      }
      const next = clock + times[current.value + 1] / 1000 - performance.now()
      timer = window.setTimeout(tick, Math.min(32, Math.max(5, Math.ceil(next))))
    }
    tick()
  }
  onUnmounted(() => {
    pause()
    void audio?.close()
  })
  return { playing, buffering, pause, play }
}
