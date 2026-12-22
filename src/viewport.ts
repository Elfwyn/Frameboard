import { computed, ref } from 'vue'
import { clamp } from './motion'
import type { Point } from './model'

// Pan is stored as a fraction of the viewport, so a resize keeps the same crop.
export function useViewport() {
  const viewport = ref<HTMLElement>()
  const origin = ref<Point>([0, 0])
  const scale = ref(1)
  const transform = computed(
    () => `translate(${origin.value[0] * 100}%,${origin.value[1] * 100}%) scale(${scale.value})`,
  )
  function relative(e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const box = viewport.value!.getBoundingClientRect()
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
  }
  function point(e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const p = relative(e)
    const axis = (i: number, size: number) =>
      clamp(Math.round(((p[i] - origin.value[i]) * size) / scale.value), 0, size)
    return [axis(0, 1280), axis(1, 720)]
  }
  function project(p: Point): Point {
    return [
      100 * (origin.value[0] + (scale.value * p[0]) / 1280),
      100 * (origin.value[1] + (scale.value * p[1]) / 720),
    ]
  }
  function translate(x: number, y: number) {
    origin.value = [clamp(x, 1 - scale.value, 0), clamp(y, 1 - scale.value, 0)]
  }
  function zoom(e: WheelEvent) {
    const [x, y] = relative(e)
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 500 : 1)
    const next = clamp(scale.value * Math.exp(-delta * 0.0018), 1, 10)
    const ratio = next / scale.value
    scale.value = next
    translate(x - (x - origin.value[0]) * ratio, y - (y - origin.value[1]) * ratio)
  }
  function reset() {
    scale.value = 1
    translate(0, 0)
  }
  let panOffset: Point | null = null
  function beginPan(e: PointerEvent) {
    const p = relative(e)
    panOffset = [p[0] - origin.value[0], p[1] - origin.value[1]]
  }
  function pan(e: PointerEvent) {
    if (!panOffset) return
    const p = relative(e)
    translate(p[0] - panOffset[0], p[1] - panOffset[1])
  }
  return { viewport, point, project, scale, transform, zoom, reset, beginPan, pan }
}
