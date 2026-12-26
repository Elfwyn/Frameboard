import { tr, errorText } from '@/app/i18n'
import { ref, shallowRef, watch, type Ref } from 'vue'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { mediaRoot } from '@/project/storage/images'
import { browserRequest, call, dataUrl } from '@/project/storage/files'
import { type Board, type Track } from '@/project/model'
import { audioExtension } from './audioFormats'

/**
 * Validate and store an imported soundtrack.
 * @param label - Display label.
 * @param data - Base64 payload.
 * @param sourceName - File name used to detect the format.
 * @returns A promise resolving to the stored track record.
 */
export async function storeAudio(label: string, data: string, sourceName = label): Promise<Track> {
  const ext = audioExtension(sourceName)
  if (!ext) throw Error(tr('unknownFormat'))
  if (typeof data !== 'string' || !data || data.length > 93_333_336) throw Error(tr('audioLimit'))
  const file = crypto.randomUUID() + '.' + ext
  await call('add_audio', { name: file, data })
  return { file, label }
}

/**
 * Decode a browser soundtrack and sample its peaks.
 * @param name - File name.
 * @returns A promise resolving to decoded audio, duration and peaks.
 */
async function prepareBrowser(name: string) {
  const context = new OfflineAudioContext(2, 1, 44100)
  /**
   * Fetch original or transcoded audio.
   * @param command - Command name.
   * @returns A promise resolving to a decoded audio buffer.
   */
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

/**
 * Synchronize the loaded soundtrack with the board.
 * @param board - Reactive storyboard.
 * @param time - Playhead in seconds.
 * @param pause - Callback to stop playback.
 * @returns Loading state, samples and import controls.
 */
export function useTracks(board: Ref<Board>, time: Ref<number>, pause: () => void) {
  const desktop = isTauri()
  const loading = ref(false),
    failure = ref('')
  const length = ref(0),
    peaks = shallowRef<Uint8Array>()

  let loaded = '',
    queue = Promise.resolve(),
    buffer: AudioBuffer | undefined
  /**
   * Replace or clear the current decoded audio.
   * @param track - Optional track record.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Read, persist and prepare a soundtrack.
   * @param file - Selected file.
   * @returns A promise resolving to the new track.
   */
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

  return {
    loading,
    failure,
    peaks,
    length,
    importTrack,
    /**
     * Access the browser playback buffer.
     * @returns The decoded buffer if available.
     */
    audioBuffer: () => buffer,
  }
}
