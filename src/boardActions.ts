import { clone, sceneImages, type Scene, type Board, type Concept } from './model'
import { uuid } from './identity'

// Keep duplicates independent even if a layer overlaps both scenes.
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
export function removeCard(board: Board, item: Concept) {
  board.gallery = board.gallery?.filter((c) => c.id !== item.id)
  if (item.video && sceneImages(board).has(item.image)) {
    board.videoSources ??= {}
    board.videoSources[item.image] = item.video
  }
}
