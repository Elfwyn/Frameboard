import { isLayer, type LayerMark } from '../layers/effects'
import type { Scene } from '../model'

export type Strip = {
  owner: number
  last: number
  slot: number
  mark?: LayerMark
  projected?: LayerMark
  from: number
  to: number
  first: boolean
  final: boolean
  image: string
}

/**
 * Measure a layer span across scenes.
 * @param scenes - Scenes in playback order.
 * @param scene - Target scene.
 * @param through - Last scene ID.
 * @returns Duration in seconds.
 */
export function spanDuration(scenes: Scene[], scene: Scene, through?: string) {
  const first = scenes.findIndex((s) => s.id === scene.id)
  const end = through ? scenes.findIndex((s) => s.id === through) : -1
  if (first < 0 || end <= first) return scene.duration
  return Math.round(scenes.slice(first, end + 1).reduce((n, s) => n + s.duration, 0) * 100) / 100
}

// The saved layer exists only on its first scene. Project its clock onto each
// intersecting row. The unclipped fractions keep fades and travel continuous.
/**
 * Project shared marks into the timeline.
 * @param scenes - Scenes in playback order.
 * @returns Render frames, strips and overlap status.
 */
export function compose(scenes: Scene[]) {
  const byId = new Map(scenes.map((s, i) => [s.id, i]))
  const starts = [0]
  for (const scene of scenes) starts.push(starts[starts.length - 1] + Math.round(scene.duration * 100))
  const overlays: LayerMark[][] = scenes.map(() => [])
  const strips: Strip[][] = scenes.map((s, owner) =>
    s.image
      ? [{ owner, last: owner, slot: 0, from: 0, to: 1, first: true, final: true, image: s.image }]
      : [],
  )
  const occupied: number[] = [Infinity]
  scenes.forEach((s, owner) => {
    for (const mark of s.marks.filter(isLayer)) {
      const l = mark.layer
      const last = Math.max(owner, byId.get(l.through || '') ?? owner)
      const length = starts[last + 1] - starts[owner]
      const a = starts[owner] + Math.round(length * (l.from ?? 0) * 1e6) / 1e6
      const b = starts[owner] + Math.round(length * (l.to ?? 1) * 1e6) / 1e6
      let slot = occupied.findIndex((end) => end <= owner)
      if (slot < 0) slot = occupied.length
      occupied[slot] = last + 1
      const image = l.image || scenes[byId.get(l.source || '') ?? -1]?.image || ''
      for (let i = owner; i <= last; i++) {
        const begin = starts[i],
          end = starts[i + 1]
        if (b <= begin || a >= end) continue
        const from = (a - begin) / (end - begin),
          to = (b - begin) / (end - begin)
        const local = owner === last ? mark : { ...mark, layer: { ...l, from, to } }
        if (l.behind) overlays[i].unshift(local)
        else overlays[i].push(local)
        if (mark.type === 'pip' && l.behind && l.source === scenes[i].id && last > owner && !l.hidden)
          strips[i] = strips[i].filter((bar) => bar.mark)
        strips[i].push({
          owner,
          last,
          mark,
          projected: local,
          slot,
          image,
          from: Math.max(0, from),
          to: Math.min(1, to),
          first: a >= begin,
          final: b <= end,
        })
      }
    }
  })
  const frames = scenes.map((s, i) =>
    overlays[i].length || s.marks.some(isLayer)
      ? { ...s, marks: [...s.marks.filter((m) => !isLayer(m)), ...overlays[i]] }
      : s,
  )
  const spanning = strips.some((row) => row.some((bar) => !bar.first || !bar.final))
  return { frames, strips, slots: occupied.length, spanning }
}

// A background extended from its own scene is a single shared source. Moving
// the start moves the stored mark too, without moving either scene's artwork.
/**
 * Move a shared mark and adjust the requested span.
 * @param scenes - Scenes in playback order.
 * @param strip - Image span.
 * @param first - New first row.
 * @param last - New last row.
 * @returns Nothing.
 */
export function resizeStrip(scenes: Scene[], strip: Strip, first: number, last: number) {
  const { mark, owner } = strip
  if (
    !scenes[first] ||
    !scenes[last] ||
    first > last ||
    mark?.layer.locked ||
    (first === owner && last === strip.last)
  )
    return
  const old = scenes[owner]
  const index = mark ? old.marks.indexOf(mark) : -1
  if (mark && index === -1) return
  const next: LayerMark = mark
    ? { ...mark, layer: { ...mark.layer } }
    : {
        id: crypto.randomUUID(),
        type: 'pip',
        a: [818, 440],
        b: [1242, 680],
        color: '#287aab',
        width: 3,
        layer: { source: old.id, behind: true, framing: 'centreCrop' },
      }
  const layer = next.layer
  layer.through = first === last ? undefined : scenes[last].id
  // Keep the unedited edge of a timed layer at its original time.
  if (layer.from || (layer.to ?? 1) < 1) {
    const was = spanDuration(scenes, old, scenes[strip.last].id)
    const length = spanDuration(scenes, scenes[first], layer.through)
    layer.from = first === owner ? (was * (layer.from ?? 0)) / length : 0
    layer.to = last === strip.last ? 1 - (was * (1 - (layer.to ?? 1))) / length : 1
    if (layer.from >= layer.to) return
  }
  const collapse =
    first === last && next.type === 'pip' && layer.behind && layer.source === scenes[first].id
  if (mark && first === owner && !collapse) old.marks.splice(index, 1, next)
  else {
    if (mark) old.marks.splice(index, 1)
    if (!collapse) scenes[first].marks.push(next)
  }
}
