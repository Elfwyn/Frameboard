import { editHistory } from '@/project/editHistory'
import { ref, onMounted } from 'vue'
import { contiguous, outlines, paintRegion } from '@/media/images/wand'
import { type Point } from '@/project/model'
import { clamp } from '@/project/timeline/motion'
import type { Bindings } from './bindings'
/**
 * Create a pixel mask from artwork and brush strokes.
 * @param dependencies - Source artwork and callbacks for accepting or cancelling the mask.
 * @returns Selection state, history and contour actions.
 */
export function useWandSelection(dependencies: Bindings) {
  const { props, emit } = dependencies
  const w = 960,
    h = 540
  const canvas = ref<HTMLCanvasElement>()
  const tolerance = ref(36),
    radius = ref(12),
    hasMask = ref(false)
  const cursor = ref<Point>()
  const painting = ref(false)
  let original: ImageData | undefined
  let alphaOnly = false
  let region = new Uint8Array(w * h)
  let gesture:
    | { id: number; start: Point; last: Point; clientX: number; tolerance: number; paint?: number }
    | undefined
  /**
   * Redraw the active selection and brush preview.
   * @returns Nothing.
   */
  function draw() {
    if (!original || !canvas.value) return
    const ctx = canvas.value.getContext('2d')!
    const preview = ctx.createImageData(w, h)
    const rgba = preview.data
    rgba.set(original.data)
    hasMask.value = region.includes(1)
    for (let i = 0; i < region.length; i++) {
      if (!region[i]) continue
      const j = i * 4
      const border = !region[i - 1] || !region[i + 1] || !region[i - w] || !region[i + w]
      if (border) {
        rgba[j] = 255
        rgba[j + 1] = 60
        rgba[j + 2] = 36
        rgba[j + 3] = 255
      } else {
        rgba[j] = rgba[j] * 0.66
        rgba[j + 1] = rgba[j + 1] * 0.66 + 74
        rgba[j + 2] = rgba[j + 2] * 0.66 + 55
        rgba[j + 3] = Math.max(rgba[j + 3], 110)
      }
    }
    ctx.putImageData(preview, 0, 0)
  }
  const placement = props.existing?.layer.flip ? props.existing.layer.placement : undefined
  const [ox, oy] = placement?.origin || [0, 0]
  const ratio = ((placement?.scale || 1) * 1280) / w
  onMounted(async () => {
    const img = new Image()
    img.src = props.src
    try {
      await img.decode()
    } catch {
      emit('error')
      return
    }
    if (!canvas.value) return
    const ctx = canvas.value.getContext('2d', { willReadFrequently: true })!
    const k = Math.min(w / img.width, h / img.height)
    const cw = img.width * k,
      ch = img.height * k
    const crop = props.crop
    if (crop) ctx.drawImage(img, crop.x * w, crop.y * h, crop.w * w, crop.h * h)
    else ctx.drawImage(img, (w - cw) / 2, (h - ch) / 2, cw, ch)
    original = ctx.getImageData(0, 0, w, h)
    // Detect transparency inside the actual bitmap, excluding letterboxing.
    let empty = 0
    for (let y = Math.ceil((h - ch) / 2) + 1; y < (h + ch) / 2 - 1; y += 4)
      for (let x = Math.ceil((w - cw) / 2) + 1; x < (w + cw) / 2 - 1; x += 4)
        if (original.data[(y * w + x) * 4 + 3] < 16) empty++
    alphaOnly = empty > (cw * ch) / 320
    if (alphaOnly && !props.existing) {
      // All visible islands of an already transparent asset are ready to use.
      // A click can still restrict the selection to a single connected area.
      region = region.map((_, i) => Number(original!.data[i * 4 + 3] >= 16))
      draw()
    }
    if (props.existing) {
      ctx.clearRect(0, 0, w, h)
      ctx.beginPath()
      for (const ring of [props.existing.points!, ...(props.existing.rings || [])]) {
        ring.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo((x - ox) / ratio, (y - oy) / ratio)
          else ctx.lineTo((x - ox) / ratio, (y - oy) / ratio)
        })
        ctx.closePath()
      }
      ctx.fill('evenodd')
      const pixels = ctx.getImageData(0, 0, w, h).data
      region = region.map((_, i) => Number(pixels[i * 4 + 3] > 127))
      draw()
    }
  })
  const { remember, step, canUndo, canRedo } = editHistory(
    () => ({ region: region.slice(), tolerance: tolerance.value }),
    (snapshot) => {
      region.set(snapshot.region)
      tolerance.value = snapshot.tolerance
      draw()
    },
    20,
  )
  /**
   * Restore a mask snapshot outside active gestures.
   * @param redo - True to redo instead of undo.
   * @returns Nothing.
   */
  function undo(redo = false) {
    if (!gesture) step(redo)
  }
  /**
   * Select all previously unselected pixels and clear selected pixels.
   * @returns Nothing.
   */
  function invert() {
    if (gesture || !original) return
    remember()
    for (let i = 0; i < region.length; i++) region[i] = 1 - region[i]
    draw()
  }
  /**
   * Locate a pointer in the selection bitmap.
   * @param e - Originating user interface event.
   * @returns Mask coordinates.
   */
  function at(e: PointerEvent): Point {
    const rect = canvas.value!.getBoundingClientRect()
    return [
      clamp(Math.floor(((e.clientX - rect.left) * w) / rect.width), 0, w - 1),
      clamp(Math.floor(((e.clientY - rect.top) * h) / rect.height), 0, h - 1),
    ]
  }
  /**
   * Begin a brush stroke or connected pixel selection.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function start(e: PointerEvent) {
    if (props.space || e.button === 1) return
    e.stopPropagation()
    if (e.button !== 0 || !original || gesture) return
    canvas.value!.setPointerCapture(e.pointerId)
    const p = at(e)
    remember()
    gesture = {
      id: e.pointerId,
      start: p,
      last: p,
      clientX: e.clientX,
      tolerance: tolerance.value,
      paint: e.altKey ? 0 : e.shiftKey ? 1 : props.paint,
    }
    move(e)
  }
  /**
   * Update the selection under the captured pointer.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function move(e: PointerEvent) {
    if (!original) return
    const p = at(e)
    cursor.value = p
    painting.value = e.altKey || e.shiftKey || props.paint !== undefined
    if (!gesture || e.pointerId !== gesture.id) return
    const g = gesture
    if (g.paint !== undefined) {
      paintRegion(region, w, h, g.last, p, radius.value, g.paint)
    } else {
      tolerance.value = clamp(Math.round(g.tolerance + e.clientX - g.clientX), 0, 255)
      region.set(contiguous(original, g.start[0], g.start[1], tolerance.value, alphaOnly))
    }
    g.last = p
    draw()
  }
  /**
   * Release the pointer and finish the mask gesture.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function stop(e: PointerEvent) {
    if (gesture?.id !== e.pointerId) return
    gesture = undefined
    if (e.type === 'pointercancel') undo()
  }
  /**
   * Paint or erase the segment since the last pointer sample.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function brush(e: WheelEvent) {
    if (!e.altKey && !e.shiftKey) return
    e.stopPropagation()
    e.preventDefault()
    radius.value = clamp(radius.value - 2 * Math.sign(e.deltaY || e.deltaX), 2, 80)
  }
  /**
   * Convert the selected pixels to editable outlines and emit them.
   * @returns Nothing.
   */
  function apply() {
    if (gesture || !hasMask.value) return
    const rings = outlines(region, w, h).map((r) =>
      r.map(([x, y]): Point => [x * ratio + ox, y * ratio + oy]),
    )
    if (rings.length) emit('apply', rings)
    else hasMask.value = false
  }
  return {
    brush,
    w,
    h,
    start,
    move,
    cursor,
    stop,
    painting,
    radius,
    canvas,
    invert,
    apply,
    undo,
    canUndo,
    canRedo,
    hasMask,
    tolerance,
  }
}
