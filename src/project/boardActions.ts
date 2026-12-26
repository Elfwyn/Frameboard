import { clone, type Scene, type Board, type Concept } from './model'
import { sceneImages } from './artwork'
import { uuid } from './identity'

// Keep duplicates independent even if a layer overlaps both scenes.
/**
 * Copy a scene with independent mark and ordering IDs.
 * @param source - Source scene.
 * @returns The new scene.
 */
export function duplicateScene(source: Scene) {
  const s = { ...clone(source), id: uuid() }
  for (const mark of s.marks) {
    mark.id = uuid()
    const { layer } = mark
    if (!layer?.orderId) continue
    const old = layer.orderId
    const id = (layer.orderId = uuid())
    if (s.layerOrder) s.layerOrder = s.layerOrder.map((key) => (key === old ? id : key))
  }
  return s
}
/**
 * Delete a row and repair dependent layers and spans.
 * @param rows - Ordered scene list.
 * @param id - Stable scene identifier.
 * @returns Nothing.
 */
export function removeScene(rows: Scene[], id: string) {
  const i = rows.findIndex((s) => s.id === id)
  if (i < 0) return
  for (const [k, row] of rows.entries()) {
    if (row.marks.some((m) => m.layer?.source === id))
      row.marks = row.marks.filter((m) => m.layer?.source !== id)
    for (const m of row.marks)
      if (m.layer?.through === id) m.layer.through = k < i - 1 ? rows[i - 1].id : undefined
  }
  rows.splice(i, 1)
}
/**
 * Remove a gallery card while retaining referenced video metadata.
 * @param board - Current storyboard.
 * @param item - Gallery entry.
 * @returns Nothing.
 */
export function removeCard(board: Board, item: Concept) {
  board.gallery = board.gallery?.filter((c) => c.id !== item.id)
  if (item.video && sceneImages(board).has(item.image)) {
    board.videoSources ??= {}
    board.videoSources[item.image] = item.video
  }
}

// Only use for a checked edit/history step in this same project. A new
// board identity means a project switch and revokes both sharing modes.
/**
 * Replace board fields while preserving project identity.
 * @param board - Current storyboard.
 * @param next - Validated replacement board.
 * @returns Nothing.
 */
export function updateCurrent(board: Board, next: Board) {
  for (const key of Object.keys(board)) if (!Object.hasOwn(next, key)) Reflect.deleteProperty(board, key)
  Object.assign(board, next)
}
