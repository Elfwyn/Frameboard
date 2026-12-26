import type { Bindings } from './bindings'
import { useScrubPlayback } from './useScrubPlayback'
import { useFrameCapture } from './useFrameCapture'
/**
 * Combine clip navigation and capture controls.
 * @param bindings - Component props, models and event callbacks.
 * @returns The scrubber context.
 */
export function useVideoScrubber(bindings: Bindings) {
  const scrubPlayback = useScrubPlayback(bindings)
  const frameCapture = useFrameCapture({ ...scrubPlayback, ...bindings })
  return { ...bindings, ...scrubPlayback, ...frameCapture }
}
export const VideoScrubberContext: import('vue').InjectionKey<ReturnType<typeof useVideoScrubber>> =
  Symbol('VideoScrubber')
