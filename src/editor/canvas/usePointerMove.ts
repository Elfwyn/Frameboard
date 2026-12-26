import { type Point, clone } from '@/project/model'
import { clamp } from '@/project/timeline/motion'
import { shapeBox, sizeMotif, maskPoints } from '@/project/layers/geometry'
import { isLayer } from '@/project/layers/effects'
import { shiftCrop } from '@/media/images/crop'
import type { useDrawingState } from '../useDrawingState'
import type { Bindings } from '../bindings'
import type { useToolSelection } from '../tools/useToolSelection'
/**
 * Update artwork during a captured gesture.
 * @param dependencies - Viewport, active gesture, draft and tool selection.
 * @returns The pointer movement handler.
 */
export function usePointerMove(
  dependencies: ReturnType<typeof useDrawingState> & Bindings & ReturnType<typeof useToolSelection>,
) {
  const { gesture, viewport, draft, panning, pan, mark, turning, direction, point } = dependencies
  /**
   * Apply the active drag, crop, transform or drawing operation.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function move(e: PointerEvent) {
    if (gesture.pointer !== e.pointerId) return
    if (gesture.cropDrag) {
      const rect = viewport.value!.getBoundingClientRect()
      draft.value.crop = shiftCrop(
        gesture.cropDrag.start,
        (e.clientX - gesture.cropDrag.x) / rect.width,
        (e.clientY - gesture.cropDrag.y) / rect.height,
      )
      return
    }
    if (panning.value) {
      pan(e)
      return
    }
    if (!gesture.drag) return
    const m = gesture.drag.shared?.m ?? mark.value
    if (!m) return
    if (turning.value && m.layer) {
      const { cx, cy, start } = turning.value
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < 3) return
      const base = gesture.drag.original.layer?.rotation ?? 0
      const angle = base + direction(e, cx, cy) - start
      // Normalize in tenths of a degree to match the layer controls.
      const tenths = e.shiftKey ? Math.round(angle / 15) * 150 : Math.round(angle * 10)
      const degrees = (((tenths + 5400) % 3600) - 1800) / 10
      turning.value.degrees = degrees
      if (degrees === 0 && gesture.drag.original.layer?.rotation === undefined) delete m.layer.rotation
      else m.layer.rotation = degrees
      return
    }
    const p = point(e),
      { at, original: o, handle, creating } = gesture.drag
    if (handle === 'travel' && m.layer) {
      m.layer.travel = [at, p]
      return
    }
    if (m.type === 'mask' && creating) {
      const last = m.points!.at(-1)!
      if (Math.hypot(last[0] - p[0], last[1] - p[1]) >= 12) m.points!.push(p)
      m.b = p
      return
    }
    if (handle === 'scale' && isLayer(o)) {
      const { x, y, w, h } = shapeBox(o)
      /**
       * Measure the distance to the motif center.
       * @param input - Point to measure ([px, py]).
       * @returns The radius in drawing units.
       */
      const radius = ([px, py]: Point) => Math.hypot(px - x - w / 2, py - y - h / 2)
      Object.assign(m, clone(o))
      if (isLayer(m)) sizeMotif(m, radius(p) / Math.max(1, radius(at)))
      return
    }
    if (m.type === 'mask' && handle) {
      const vertex = maskPoints(m)[Number(handle)]
      vertex[0] = p[0]
      vertex[1] = p[1]
      return
    }
    if (m.type === 'pen' && creating) {
      m.points!.push(p)
      return
    }
    if (!creating && !handle) {
      const points = o.type === 'mask' ? maskPoints(o) : [o.a, o.b, ...(o.points || [])]
      /**
       * Limit translation to keep the selection on the canvas.
       * @param i - Coordinate axis.
       * @param max - Canvas extent.
       * @returns The permitted displacement.
       */
      const delta = (i: number, max: number) =>
        clamp(
          p[i] - at[i],
          -Math.min(...points.map((t) => t[i])),
          max - Math.max(...points.map((t) => t[i])),
        )
      const dx = delta(0, 1280),
        dy = delta(1, 720)
      /**
       * Translate a vertex with the current drag.
       * @param t - Original point.
       * @returns The moved point.
       */
      const shift = (t: Point): Point => [t[0] + dx, t[1] + dy]
      m.a = shift(o.a)
      m.b = shift(o.b)
      if (o.points) m.points = o.points.map(shift)
      if (o.rings) m.rings = o.rings.map((r) => r.map(shift))
      if (m.type === 'mask' && m.layer?.flip) {
        const placement = o.layer?.placement || { origin: [0, 0], scale: 1 }
        m.layer.placement = { origin: shift(placement.origin), scale: placement.scale }
      }
      if (m.layer && o.layer?.travel)
        m.layer.travel = [shift(o.layer.travel[0]), shift(o.layer.travel[1])]
      return
    }
    const key = handle === '0' ? 'a' : 'b',
      other = key === 'a' ? m.b : m.a
    if (m.type === 'zoom' || m.type === 'start') {
      const sx = p[0] < other[0] ? -1 : 1,
        sy = p[1] < other[1] ? -1 : 1
      const w = Math.min(
        Math.max(Math.abs(p[0] - other[0]), (Math.abs(p[1] - other[1]) * 16) / 9),
        sx > 0 ? 1280 - other[0] : other[0],
        ((sy > 0 ? 720 - other[1] : other[1]) * 16) / 9,
      )
      m[key] = [other[0] + sx * w, other[1] + (sy * w * 9) / 16]
    } else m[key] = p
  }
  return { move }
}
