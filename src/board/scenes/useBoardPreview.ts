import { type Scene } from '@/project/model'
import type { useBoardState } from '../useBoardState'
/**
 * Create board and draft playback commands.
 * @param dependencies - Board transport, timeline and preview state.
 * @returns Board and draft playback commands.
 */
export function useBoardPreview(dependencies: ReturnType<typeof useBoardState>) {
  const { previewScenes, play, board, transport, timing } = dependencies
  /**
   * Start preview with uncommitted drawing changes.
   * @param index - Starting scene index.
   * @param rows - Temporary scene sequence.
   * @returns Nothing.
   */
  function previewDraft(index: number, rows: Scene[]) {
    previewScenes.value = rows
    play.value = index
  }
  /**
   * Close playback and release any temporary draft sequence.
   * @returns Nothing.
   */
  function closePreview() {
    play.value = undefined
    previewScenes.value = undefined
  }
  /**
   * Start preview from the beginning or current playhead.
   * @returns Nothing.
   */
  function preview() {
    const continuing =
      board.value.track && transport.time.value > 0 && transport.time.value < timing.value.total
    play.value = continuing ? -1 : 0
  }
  return { previewDraft, closePreview, preview }
}
