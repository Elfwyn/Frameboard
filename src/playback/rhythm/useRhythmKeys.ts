import { onMounted, onUnmounted } from 'vue'
import { helpTopic } from '@/handbook/help'
import type { useWaveNavigation } from './useWaveNavigation'
import type { useBeatMarkers } from './beats/useBeatMarkers'
import type { Bindings } from './bindings'
import type { useBeatSuggestions } from './beats/useBeatSuggestions'
/**
 * Register rhythm shortcuts and waveform sizing for the view lifetime.
 * @param dependencies - Transport, waveform navigation and marker editing actions.
 * @returns Nothing.
 */
export function useRhythmKeys(
  dependencies: ReturnType<typeof useWaveNavigation> &
    ReturnType<typeof useBeatMarkers> &
    Bindings &
    ReturnType<typeof useBeatSuggestions>,
) {
  const {
    drag,
    panning,
    cancelDrag,
    emit,
    history,
    nudge,
    toggle,
    audition,
    addBeat,
    remove,
    pause,
    pan,
    time,
    span,
    root,
    width,
    wave,
  } = dependencies
  /**
   * Handle playback and marker editing shortcuts.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    if (helpTopic.value || e.isComposing || document.querySelector('.q-dialog,.q-menu')) return
    if (e.key === 'Escape') {
      if (drag.value || panning.value) cancelDrag()
      else emit('close')
    } else if (
      drag.value ||
      panning.value ||
      (e.target as HTMLElement)?.closest('input,select,textarea')
    )
      return
    else if (e.ctrlKey || e.metaKey) {
      if (e.code !== 'KeyZ' && e.code !== 'KeyY') return
      history(e.shiftKey || e.code === 'KeyY')
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
      nudge((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.1 : 0.01))
    else if (e.code === 'Space') {
      if (!e.repeat) toggle()
    } else if (e.code === 'KeyR') {
      if (!e.repeat) audition()
    } else if (e.code === 'KeyM') {
      if (!e.repeat) addBeat()
    } else if (e.key === 'Delete' || e.key === 'Backspace') remove()
    else return
    e.preventDefault()
  }
  let observer: ResizeObserver
  onMounted(() => {
    pause()
    pan(time.value - span.value / 3)
    root.value!.focus()
    observer = new ResizeObserver(([entry]) => {
      width.value = Math.max(1, entry.contentRect.width)
    })
    observer.observe(wave.value!)
    window.addEventListener('keydown', key)
  })
  onUnmounted(() => {
    pause()
    observer.disconnect()
    window.removeEventListener('keydown', key)
  })
}
