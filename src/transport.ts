import { tr, errorText } from './i18n'
import {
  computed,
  inject,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  watch,
  type InjectionKey,
  type Ref,
} from 'vue'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { Notify } from 'quasar'
import { mediaRoot, browserRequest, call, dataUrl, type Board, type Track } from './model'
import { clamp } from './motion'
import { audioExtension } from './audioFormats'
import { timeline } from './time'

export async function storeAudio(label: string, data: string, sourceName = label): Promise<Track> {
  const ext = audioExtension(sourceName)
  if (!ext) throw Error(tr('unknownFormat'))
  if (typeof data !== 'string' || !data || data.length > 93_333_336) throw Error(tr('audioLimit'))
  const file = crypto.randomUUID() + '.' + ext
  await call('add_audio', { name: file, data })
  return { file, label }
}

async function prepareBrowser(name: string) {
  const context = new OfflineAudioContext(2, 1, 44100)
  const decode = async (command: string) => {
    const response = mediaRoot
      ? await fetch(mediaRoot + 'audio/' + name)
      : await browserRequest(command, { name })
    return context.decodeAudioData(await response.arrayBuffer())
  }
  // Chromium builds differ in their support for AAC, ALAC and other codecs.
  const audio = await decode('original_audio').catch((e) => {
    if (mediaRoot) throw e
    return decode('decoded_audio')
  })
  const peaks = new Uint8Array(Math.ceil(audio.duration * 500))
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const channel = audio.getChannelData(c)
    for (let i = 0; i < channel.length; i++) {
      const bin = Math.floor((i * 500) / audio.sampleRate)
      peaks[bin] = Math.max(peaks[bin], Math.min(255, Math.abs(channel[i]) * 255))
    }
  }
  return { audio, peaks, length: audio.duration }
}

// One transport owns both the paper cursor and the preview. Changing rows never restarts audio.
function createTransport(board: Ref<Board>, preview: Ref<boolean>) {
  const timing = computed(() => timeline(board.value))
  const time = ref(0),
    playing = ref(false),
    loading = ref(false),
    failure = ref('')
  const length = ref(0),
    peaks = shallowRef<Uint8Array>()
  const total = computed(() =>
    preview.value ? timing.value.total : Math.max(timing.value.total, length.value),
  )
  const index = computed(() => {
    const shots = timing.value.shots
    if (time.value >= timing.value.total && timing.value.total < total.value) return shots.length
    return shots.findLastIndex((s) => s.start <= time.value)
  })
  let context: AudioContext | undefined,
    buffer: AudioBuffer | undefined,
    source: AudioBufferSourceNode | undefined
  let frame = 0,
    fallback = 0,
    version = 0,
    loaded = '',
    queue = Promise.resolve()
  const desktop = isTauri()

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
    function fail(e: unknown) {
      if (version !== token) return
      pause()
      Notify.create({ type: 'negative', message: tr('playFailed') + ' ' + errorText(e) })
    }
    // A visible WebKit window can stop receiving animation frames. Use one
    // outstanding callback, and always sample the actual audio playhead.
    function schedule() {
      const run = () => {
        if (version !== token) return
        cancelAnimationFrame(frame)
        window.clearTimeout(fallback)
        void tick()
      }
      frame = requestAnimationFrame(run)
      if (desktop) fallback = window.setTimeout(run, 34)
    }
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
          source.buffer = buffer!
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
  function toggle() {
    if (playing.value) pause()
    else void play()
  }
  function seek(t: number) {
    const value = clamp(t, 0, total.value)
    if (playing.value && value < total.value) void play(value)
    else {
      pause()
      time.value = value
    }
  }

  async function prepare(track?: Track) {
    const name = track?.file || ''
    if (name === loaded && !failure.value) return
    pause()
    time.value = 0
    failure.value = ''
    if (!name) {
      if (desktop) await invoke('stop_audio', { unload: true })
      loaded = ''
      peaks.value = undefined
      buffer = undefined
      length.value = 0
      return
    }
    if (desktop) {
      const [duration, samples] = await invoke<[number, number[]]>('prepare_audio', { name })
      peaks.value = Uint8Array.from(samples)
      length.value = duration
    } else {
      const data = await prepareBrowser(name)
      peaks.value = data.peaks
      buffer = data.audio
      length.value = data.length
    }
    loaded = name
  }
  async function importTrack(file: File) {
    if (loading.value) throw Error(tr('busyAudio'))
    if (!audioExtension(file.name) || file.size > 70_000_000) throw Error(tr('chooseAudio'))
    loading.value = true
    pause()
    try {
      const track = await storeAudio(file.name, (await dataUrl(file)).split(',')[1])
      await prepare(track)
      return track
    } finally {
      loading.value = false
    }
  }
  watch(
    () => board.value.track?.file,
    () => {
      const track = board.value.track
      if ((track?.file || '') === loaded && !failure.value && !loading.value) return
      pause()
      loading.value = true
      queue = queue.then(async () => {
        try {
          await prepare(track)
        } catch (e) {
          buffer = undefined
          peaks.value = undefined
          length.value = 0
          loaded = ''
          failure.value = tr('unavailable') + ' ' + errorText(e)
        } finally {
          if (board.value.track?.file === track?.file) loading.value = false
        }
      })
    },
  )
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
export function provideTransport(board: Ref<Board>, preview: Ref<boolean>) {
  const transport = createTransport(board, preview)
  provide(key, transport)
  return transport
}
export function useTransport() {
  return inject(key)!
}
