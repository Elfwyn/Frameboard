import { onMounted, onUnmounted } from 'vue'
import { tr, errorText } from '@/app/i18n'
import { addImage } from '@/project/storage/images'
import { frameDetails } from '../credits'
import { frames, inspect } from '../decode'
import { closeClip } from '../library'
import type { useScrubPlayback } from './useScrubPlayback'
import type { Bindings } from './bindings'
/**
 * Coordinate clip capture, sharing and keyboard shortcuts.
 * @param dependencies - Clip metadata, playback state and image selection callbacks.
 * @returns Capture and grant controls.
 */
export function useFrameCapture(dependencies: ReturnType<typeof useScrubPlayback> & Bindings) {
  const {
    api,
    saving,
    failed,
    props,
    source,
    playing,
    pause,
    current,
    lifecycle,
    cache,
    saved,
    emit,
    step,
    togglePlayback,
    jumpChapter,
    activeChapter,
    move,
    last,
    finish,
  } = dependencies
  /**
   * Toggle API access to the open source.
   * @returns A promise that resolves on completion.
   */
  async function shareVideo() {
    if (!api || saving.value) return
    saving.value = true
    failed.value = ''
    try {
      await api.shareVideo(props.clip, source.value)
    } catch {
      failed.value = tr('videoError')
    } finally {
      saving.value = false
    }
  }
  /**
   * Import the selected full-resolution frame with its provenance.
   * @returns A promise that resolves on completion.
   */
  async function grab() {
    if (playing.value) pause()
    const index = current.value
    if (lifecycle.disposed || saving.value || !cache.has(index) || saved.value) return
    saving.value = true
    failed.value = ''
    try {
      const png = (await frames(props.clip.token, source.value, index, 1, true)).get(index)
      if (!png) throw Error('ERR:videoIndex')
      const image = await addImage(png)
      emit('grab', { id: crypto.randomUUID(), image, ...frameDetails(props.clip, source.value, index) })
    } catch (e) {
      failed.value = errorText(e)
    } finally {
      saving.value = false
    }
  }
  /**
   * Handle video navigation and capture shortcuts.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    if (e.target instanceof Element && e.target.closest('.chapter-select,.chapter-options')) return
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    switch (e.code) {
      case 'ArrowLeft':
      case 'Comma':
        step(e.shiftKey ? -10 : -1)
        break
      case 'ArrowRight':
      case 'Period':
        step(e.shiftKey ? 10 : 1)
        break
      case 'KeyK':
        if (!e.repeat) togglePlayback()
        break
      case 'PageUp':
        jumpChapter(activeChapter.value - 1)
        break
      case 'PageDown':
        jumpChapter(activeChapter.value + 1)
        break
      case 'Home':
        move(0)
        break
      case 'End':
        move(last.value)
        break
      case 'Space':
      case 'Enter':
        if (!e.repeat) void grab()
        break
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  onMounted(async () => {
    window.addEventListener('keydown', key, true)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    try {
      source.value = await inspect(props.clip.token)
      if (!lifecycle.disposed) move(props.target ?? 0)
    } catch (e) {
      if (!lifecycle.disposed) failed.value = errorText(e)
    }
  })
  onUnmounted(() => {
    lifecycle.disposed = true
    window.removeEventListener('keydown', key, true)
    window.removeEventListener('pointerup', finish)
    window.removeEventListener('pointercancel', finish)
    void closeClip(props.clip.token).catch(() => {})
  })
  return { grab, shareVideo }
}
