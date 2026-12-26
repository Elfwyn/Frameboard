import type { Bindings } from './bindings'
import { useWaveNavigation } from './useWaveNavigation'
import { useBeatMarkers } from './beats/useBeatMarkers'
import { useBeatSuggestions } from './beats/useBeatSuggestions'
import { useRhythmKeys } from './useRhythmKeys'
/**
 * Combine waveform navigation, beat editing and cut commands.
 * @param bindings - Component props, models and event callbacks.
 * @returns The rhythm view context.
 */
export function useRhythmView(bindings: Bindings) {
  const waveNavigation = useWaveNavigation(bindings)
  const beatMarkers = useBeatMarkers({ ...waveNavigation, ...bindings })
  const beatSuggestions = useBeatSuggestions({ ...beatMarkers, ...waveNavigation, ...bindings })
  useRhythmKeys({
    ...waveNavigation,
    ...beatMarkers,
    ...bindings,
    ...beatSuggestions,
  })
  return { ...bindings, ...waveNavigation, ...beatMarkers, ...beatSuggestions }
}
export const RhythmViewContext: import('vue').InjectionKey<ReturnType<typeof useRhythmView>> =
  Symbol('RhythmView')
