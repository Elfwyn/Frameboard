import { clone, empty, type Board, type Scene } from '../model'
import { timeline } from './time'
import { videoTracks } from './cutPlan'

/**
 * Round a timestamp to the editing grid.
 * @param time - Time in seconds.
 * @returns Whole hundredths of a second.
 */
export const ticks = (time: number) => Math.round(time * 100)
/**
 * Normalize marker spacing and remove boundary duplicates.
 * @param times - Ordered timestamps.
 * @param length - Track duration in seconds.
 * @returns Sorted unique marker times.
 */
export function sortedMarkers(times: number[], length: number) {
  const end = ticks(length)
  return [...new Set(times.map(ticks).filter((t) => t > 0 && t < end))]
    .sort((a, b) => a - b)
    .map((t) => t / 100)
}

/**
 * Create shots between successive markers.
 * @param markers - Beat positions in seconds.
 * @param length - Track duration in seconds.
 * @returns New blank scenes.
 */
export function generateScenes(markers: number[], length: number) {
  const cuts = [0, ...sortedMarkers(markers, length).map(ticks), ticks(length)]
  return cuts.slice(1).map((end, i) => ({ ...empty(), duration: (end - cuts[i]) / 100 }))
}

/**
 * Split scenes at interior markers while preserving shared layers.
 * @param board - Current storyboard.
 * @param markers - Beat positions in seconds.
 * @returns The revised scene list.
 */
export function splitScenes(board: Board, markers: number[]) {
  const { shots, total } = timeline(board)
  const cuts = sortedMarkers(markers, total).map(ticks)
  const tracks = videoTracks(board)
  let k = 0
  const tails = new Map<string, string>()
  const scenes = board.scenes.flatMap((original, i) => {
    const start = ticks(shots[i].start),
      end = ticks(shots[i].end)
    while (k < cuts.length && cuts[k] <= start) k++
    if (k === cuts.length || cuts[k] >= end) return [original]
    const parts: Scene[] = []
    let left = start
    while (left < end) {
      const right = Math.min(cuts[k] ?? end, end)
      const scene = clone(original)
      scene.duration = (right - left) / 100
      if (left > start) {
        scene.id = crypto.randomUUID()
        scene.lyrics = ''
        scene.dialogue = ''
        scene.marks = scene.marks.filter((m) => !m.layer).map((m) => ({ ...m, id: crypto.randomUUID() }))
        if (tracks[i].some((track) => track.slot === 0))
          scene.videoOffset = (ticks(original.videoOffset ?? 0) + left - start) / 100
      }
      if (right < end) {
        scene.transition = 'Schnitt'
        delete scene.transitionDuration
        k++
      }
      parts.push(scene)
      left = right
    }
    const lastId = parts[parts.length - 1].id
    for (const m of parts[0].marks) {
      if (m.layer) m.layer.through ??= lastId
    }
    tails.set(original.id, lastId)
    return parts
  })
  // A span ending at a split row includes its new tail as well.
  return scenes.map((s) =>
    s.marks.some((m) => m.layer?.through && tails.has(m.layer.through))
      ? {
          ...s,
          marks: s.marks.map((m) =>
            m.layer?.through && tails.has(m.layer.through)
              ? { ...m, layer: { ...m.layer, through: tails.get(m.layer.through) } }
              : m,
          ),
        }
      : s,
  )
}

// Move each interior boundary at most half a second. A marker cannot swallow
// an adjacent scene, and the endpoints and total duration remain fixed.
/**
 * Shift eligible cut boundaries toward nearby markers.
 * @param board - Current storyboard.
 * @param markers - Beat positions in seconds.
 * @returns Aligned timing and change counts.
 */
export function alignCuts(board: Board, markers: number[]) {
  const { shots, total } = timeline(board)
  const marks = sortedMarkers(markers, total).map(ticks)
  const boundaries = shots.map((s) => ticks(s.start))
  boundaries.push(ticks(total))
  const matched: number[] = []
  let changed = 0
  let k = 0
  for (let i = 1; i < shots.length; i++) {
    const current = boundaries[i]
    while (k < marks.length && marks[k] < current - 50) k++
    let best = 51
    for (let j = k; j < marks.length && marks[j] <= current + 50; j++) {
      const delta = Math.abs(marks[j] - current)
      if (delta < best && marks[j] > boundaries[i - 1] && marks[j] < boundaries[i + 1]) {
        best = delta
        boundaries[i] = marks[j]
      }
    }
    if (best <= 50) matched.push(boundaries[i] / 100)
    if (boundaries[i] !== current) changed++
  }
  return {
    changed,
    matched,
    scenes: board.scenes.map((s, i) => ({ ...s, duration: (boundaries[i + 1] - boundaries[i]) / 100 })),
  }
}
