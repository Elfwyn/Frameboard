import { computed } from 'vue'
import { type Mark } from '@/project/model'
import { shapeBox } from '@/project/layers/geometry'
import { isLayer } from '@/project/layers/effects'
import type { Bindings } from './bindings'
/**
 * Derive SVG guide geometry and stacking.
 * @param dependencies - Mark data, selection and overlay options.
 * @returns Selection bounds, drawing order and arrow transforms.
 */
export function useMarkGeometry(dependencies: Bindings) {
  const { props } = dependencies
  const box = computed(() => {
    const m = props.marks[props.selected ?? -1]
    if (
      !m ||
      !isLayer(m) ||
      m.type !== 'mask' ||
      !m.layer.flip ||
      m.layer.locked ||
      m.layer.hidden ||
      props.contour
    )
      return
    const { x, y, w, h } = shapeBox(m)
    // Keep the handle reachable when the top of a tall or rotated frame
    // extends off the canvas. Mirroring the art must not flip the controls.
    const cx = x + w / 2,
      cy = y + h / 2
    const angle = m.layer.rotation || 0
    const radians = (angle * Math.PI) / 180
    const dx = Math.sin(radians),
      dy = -Math.cos(radians)
    /**
     * Measure travel along an axis before reaching an edge.
     * @param center - Axis origin.
     * @param limit - Axis extent.
     * @param direction - Signed direction component.
     * @returns The available displacement factor.
     */
    const room = (center: number, limit: number, direction: number) =>
      direction === 0 ? Infinity : ((direction > 0 ? limit - 18 : 18) - center) / direction
    /**
     * Find the nearest canvas boundary on a ray.
     * @param sign - Ray direction sign.
     * @returns The bounded travel factor.
     */
    const available = (sign: number) => Math.min(room(cx, 1280, sign * dx), room(cy, 720, sign * dy))
    const side = available(1) < 26 ? -1 : 1
    const distance = Math.max(20, Math.min(h / 2 + 30, available(side)))
    return {
      rotation: {
        transform: `translate(${cx} ${cy}) rotate(${angle})`,
        edge: (-side * h) / 2,
        grip: -side * distance,
      },
      x,
      y,
      width: w,
      height: h,
      corners: [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
    }
  })
  // Paint the sketch under composited layers and all direction guides above them.
  // Mark indices always refer to the unmodified scene, including during selection.
  const paintOrder = computed(() => {
    const ink: number[] = [],
      guides: number[] = []
    props.marks.forEach((m, i) => {
      if (!m.layer?.hidden) (m.type === 'pen' ? ink : guides).push(i)
    })
    // Keep the selected handles above the artwork without covering other figures.
    const selected = props.selected ?? -1
    const i = guides.indexOf(selected)
    if (i >= 0 && props.marks[selected].layer) guides.push(...guides.splice(i, 1))
    return [...ink, -1, ...guides]
  })
  /**
   * Align an arrowhead with its final segment.
   * @param m - Drawing mark.
   * @returns The SVG transform.
   */
  function head(m: Mark) {
    const dx = m.b[0] - m.a[0],
      dy = m.b[1] - m.a[1]
    return 'translate(' + m.b.join(' ') + ') rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')'
  }
  return { paintOrder, box, head }
}
