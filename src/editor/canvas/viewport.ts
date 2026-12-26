import { computed, ref } from 'vue'
import { clamp } from '@/project/timeline/motion'
import type { Point } from '@/project/model'

// Pan is stored as a fraction of the viewport, so a resize keeps the same crop.
/**
 * Track zoom and pan in viewport fractions.
 * @returns Coordinate conversions and gesture handlers.
 */
export function useViewport() {
  const viewport = ref<HTMLElement>()
  const origin = ref<Point>([0, 0])
  const scale = ref(1)
  const transform = computed(
    () => `translate(${origin.value[0] * 100}%,${origin.value[1] * 100}%) scale(${scale.value})`,
  )
  /**
   * Locate the pointer in the viewport.
   * @param e - Originating user interface event.
   * @returns Normalized coordinates.
   */
  function relative(e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const box = viewport.value!.getBoundingClientRect()
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
  }
  /**
   * Convert pointer coordinates to drawing space.
   * @param e - Originating user interface event.
   * @returns A bounded canvas point.
   */
  function point(e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const p = relative(e)
    /**
     * Map one pointer axis into the sketch.
     * @param i - Coordinate axis.
     * @param size - Axis extent in pixels.
     * @returns The rounded pixel coordinate.
     */
    const axis = (i: number, size: number) =>
      clamp(Math.round(((p[i] - origin.value[i]) * size) / scale.value), 0, size)
    return [axis(0, 1280), axis(1, 720)]
  }
  /**
   * Map a sketch point onto the transformed viewport.
   * @param p - Point in drawing coordinates.
   * @returns Horizontal and vertical percentages.
   */
  function project(p: Point): Point {
    return [
      100 * (origin.value[0] + (scale.value * p[0]) / 1280),
      100 * (origin.value[1] + (scale.value * p[1]) / 720),
    ]
  }
  /**
   * Limit the viewport offset to the scaled drawing.
   * @param x - Horizontal fraction.
   * @param y - Vertical fraction.
   * @returns Nothing.
   */
  function translate(x: number, y: number) {
    origin.value = [clamp(x, 1 - scale.value, 0), clamp(y, 1 - scale.value, 0)]
  }
  /**
   * Change magnification around the wheel location.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function zoom(e: WheelEvent) {
    const [x, y] = relative(e)
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 500 : 1)
    const next = clamp(scale.value * Math.exp(-delta * 0.0018), 1, 10)
    const ratio = next / scale.value
    scale.value = next
    translate(x - (x - origin.value[0]) * ratio, y - (y - origin.value[1]) * ratio)
  }
  /**
   * Restore the full drawing view.
   * @returns Nothing.
   */
  function reset() {
    scale.value = 1
    translate(0, 0)
  }
  let panOffset: Point | null = null
  /**
   * Remember the offset between pointer and drawing.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function beginPan(e: PointerEvent) {
    const p = relative(e)
    panOffset = [p[0] - origin.value[0], p[1] - origin.value[1]]
  }
  /**
   * Update the viewport from the active pan gesture.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function pan(e: PointerEvent) {
    if (!panOffset) return
    const p = relative(e)
    translate(p[0] - panOffset[0], p[1] - panOffset[1])
  }
  return { viewport, point, project, scale, transform, zoom, reset, beginPan, pan }
}
