import { svgLook } from '@/media/images/imageLook'
import { clamp, progress } from '../timeline/motion'
import { type LayerMark } from './effects'
import { shapeBox, alignment } from './geometry'

/**
 * Place the extracted motif in its target frame.
 * @param mark - Drawing mark.
 * @returns The SVG placement transform.
 */
export function motifTransform(mark: LayerMark) {
  if (mark.layer.behind || mark.type === 'split') return
  const { x, y, w, h } = shapeBox(mark)
  return svgLook(mark.layer, x + w / 2, y + h / 2)
}

/**
 * Evaluate timing, position and appearance for rendering.
 * @param mark - Drawing mark.
 * @param t - Normalized scene time.
 * @returns The layer render state.
 */
export function layerState(mark: LayerMark, t?: number) {
  const l = mark.layer
  const { from = 0, to = 1, travel, entry, opacity = 1 } = l
  // The paper shows all planned layers together, including short inserts.
  const staticView = t === undefined
  const u = staticView ? 1 : clamp((t - from) / (to - from), 0, 1)
  const p = staticView ? 0 : progress(t, l)
  const dx = travel ? (travel[1][0] - travel[0][0]) * p : 0
  const dy = travel ? (travel[1][1] - travel[0][1]) * p : 0
  const enter = staticView ? 1 : Math.min(1, u * 4)
  const alpha =
    entry === 'fadeBoth' && !staticView
      ? Math.min(enter, (1 - u) * 4)
      : entry === 'fadeIn' || entry === 'popIn'
        ? enter
        : 1
  const { x, y, w, h } = shapeBox(mark)
  const cx = x + w / 2,
    cy = y + h / 2
  const scale = entry === 'popIn' ? 0.65 + 0.35 * enter : 1
  return {
    active: !l.hidden && (staticView || (t >= from && (t < to || to === 1))),
    alpha: alpha * (l.behind ? 1 : opacity),
    transform:
      'translate(' +
      (dx + cx * (1 - scale)) +
      ' ' +
      (dy + cy * (1 - scale)) +
      ') scale(' +
      scale +
      ')' +
      (motifTransform(mark) || ''),
    wipe: entry === 'wipeIn' ? enter : 1,
    local: p,
    placement:
      mark.type === 'mask' && l.flip && l.placement
        ? 'translate(' + l.placement.origin.join(' ') + ') scale(' + l.placement.scale + ')'
        : undefined,
    align: alignment[l.framing || 'fullFrame'] + ' slice',
    box:
      mark.type === 'pip' || (mark.type === 'split' && l.framing && l.framing !== 'fullFrame')
        ? { x, y, w, h }
        : { x: 0, y: 0, w: 1280, h: 720 },
  }
}
