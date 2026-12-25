import { uuid } from './identity'
import type { LayerMark } from './effects'
import type { Scene } from './model'
import type { Strip } from './spans'

// null represents the scene artwork. A shared mark is stored on its owner,
// but its depth can be different in each shot, even after a cut or a resize.
export type Level = LayerMark | null
export function depth(scene: Scene) {
  const ranks = new Map(scene.layerOrder?.map((id, i) => [id, i]))
  return (m: Level) =>
    ranks.get(m ? (m.layer.orderId ?? '') : null) ??
    (m?.layer.behind ? ranks.size + 1 : m ? -1 : ranks.size)
}

export function panelRows(scene: Scene, layers: LayerMark[], strips: Strip[]) {
  const shared = strips.flatMap(({ mark }) => (mark && !layers.includes(mark) ? [mark] : []))
  const all = [...shared, ...layers]
  const base = strips.some((b) => !b.mark) || (!scene.image && scene.marks.some((m) => m.type === 'pen'))
  const rows: Level[] = [
    ...all.filter((m) => !m.layer.behind).reverse(),
    ...(base ? [null] : []),
    ...all.filter((m) => m.layer.behind),
  ]
  const rank = depth(scene)
  return rows.sort((a, b) => rank(a) - rank(b))
}

export function saveOrder(scene: Scene, rows: Level[]) {
  // Retain the native paint order for ordinary, independent local layers.
  // Never move a spanning mark in its owner's array when sorting one shot.
  const local = rows.filter((m): m is LayerMark => !!m)
  if (local.every((m) => !m.layer.through && !m.layer.behind && scene.marks.includes(m))) {
    const ordered = [...local].reverse()
    let pos = 0
    scene.marks = scene.marks.map((m) => (m.layer ? ordered[pos++] : m))
    if (!rows.includes(null) || rows.at(-1) === null) {
      delete scene.layerOrder
      return
    }
  }
  scene.layerOrder = rows.map((m) => (m ? (m.layer.orderId ??= uuid()) : null))
}
