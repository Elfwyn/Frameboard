import type { Board, Scene } from './model'

/**
 * Collect artwork referenced by scenes, layers and gallery cards.
 * @param board - Current storyboard.
 * @returns A set of asset names.
 */
export function sceneImages(board: Board) {
  return new Set([
    ...(board.gallery || []).map((c) => c.image),
    ...board.scenes
      .flatMap((s) => [s.image, ...s.marks.map((m) => m.layer?.image || '')])
      .filter(Boolean),
  ])
}

/**
 * Replace scene artwork and clear dependent adjustments.
 * @param s - Scene being edited.
 * @param image - Image asset name.
 * @returns Nothing.
 */
export function replaceBackground(s: Scene, image: string) {
  if (s.image === image) return
  delete s.videoOffset
  delete s.crop
  delete s.look
  delete s.filter
  s.image = image
}
