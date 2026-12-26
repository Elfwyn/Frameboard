import { transitionTime } from './motion'
import { isLayer } from '../layers/effects'
import { compose } from './spans'
import { timeline } from './time'
import type { Board, VideoSource } from '../model'

// Slot 0 is the base artwork. The remaining slots follow LayerStack paint order.
/**
 * Collect active video sources per composited scene.
 * @param board - Current storyboard.
 * @returns Source slots and playback ranges.
 */
export function videoTracks(board: Board) {
  const sources = new Map<string, VideoSource>(Object.entries(board.videoSources || {}))
  for (const item of board.gallery || []) if (item.video) sources.set(item.image, item.video)
  const byId = new Map(board.scenes.map((s) => [s.id, s]))
  return compose(board.scenes).frames.map((s) => {
    const tracks: {
      role: string
      source: VideoSource & { offsetUs?: number }
      slot: number
      from: number
      to: number
    }[] = []
    /**
     * Register one source in the scene track list.
     * @param role - Source role.
     * @param slot - Compositing slot.
     * @param image - Image asset name.
     * @param from - Start fraction.
     * @param to - End fraction.
     * @param initial - Initial source offset.
     * @returns Nothing.
     */
    function add(role: string, slot: number, image?: string, from = 0, to = 1, initial = 0) {
      const source = image && sources.get(image)
      if (source) {
        const offset = slot === 0 ? s.videoOffset : initial + Math.max(0, -from) * s.duration
        tracks.push({
          role,
          source: offset ? { ...source, offsetUs: Math.round(offset * 1e6) } : source,
          slot,
          from: Math.max(0, from),
          to: Math.min(1, to),
        })
      }
    }
    add('main', 0, s.image)
    s.marks.filter(isLayer).forEach(({ type, layer }, index) => {
      if (!layer.hidden && layer.opacity !== 0)
        add(
          type + '-' + (index + 1),
          index + 1,
          layer.source ? byId.get(layer.source)?.image : layer.image,
          layer.from,
          layer.to,
          layer.source ? byId.get(layer.source)?.videoOffset : 0,
        )
    })
    return tracks
  })
}

// The cut receives clean source material for the entire shot, including its handles.
/**
 * Build export instructions including transition handles.
 * @param board - Current storyboard.
 * @returns Ordered shot and source ranges.
 */
export function cutPlan(board: Board) {
  const { shots } = timeline(board)
  const tracks = videoTracks(board)
  /**
   * Compute extra material needed for a transition.
   * @param i - Zero-based scene index.
   * @returns The handle duration in microseconds.
   */
  const handle = (i: number) => {
    const s = board.scenes[i]
    return s && s.transition !== 'Schnitt' && i + 1 < shots.length
      ? Math.round(transitionTime(s) * 1e6)
      : 0
  }
  return board.scenes.map((s, i) => {
    const clips = tracks[i].map(({ source, role }) => ({ source, role }))
    return {
      title: s.title,
      startUs: Math.round(shots[i].start * 1e6),
      durationUs: Math.round((shots[i].end - shots[i].start) * 1e6),
      transition: s.transition,
      headUs: handle(i - 1),
      tailUs: handle(i),
      clips,
    }
  })
}
