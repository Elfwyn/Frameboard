import { uuid } from '../identity'
import type { LayerMark } from './effects'
import type { Scene } from '../model'
import type { Strip } from '../timeline/spans'

// null represents the scene artwork. A shared mark is stored on its owner,
// but its depth can be different in each shot, even after a cut or a resize.
export type Level = LayerMark | null
/**
 * Resolve the stacking order for a scene.
 * @param scene - Target scene.
 * @returns A rank function for artwork and layers.
 */
export function depth(scene: Scene) {
  const ranks = new Map(scene.layerOrder?.map((id, i) => [id, i]))
  /**
   * Resolve a layer's position relative to the background.
   * @param m - Layer to rank, or null for the scene artwork.
   * @returns The stored position or the default depth for that layer.
   */
  const rank = (m: Level) =>
    ranks.get(m ? (m.layer.orderId ?? '') : null) ??
    (m?.layer.behind ? ranks.size + 1 : m ? -1 : ranks.size)
  return rank
}

/**
 * Sort local and inherited layers for editing.
 * @param scene - Target scene.
 * @param layers - Local layers.
 * @param strips - Projected strips.
 * @returns Ordered panel rows.
 */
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

/**
 * Persist a panel reorder without changing shared ownership.
 * @param scene - Target scene.
 * @param rows - Ordered artwork and layer rows.
 * @returns Nothing.
 */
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
