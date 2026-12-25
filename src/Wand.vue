<script setup lang="ts">
import { editHistory } from './editHistory'
import { ref, onMounted } from 'vue'
import { contiguous, outlines } from './wand'
import type { Point } from './model'
import type { LayerMark } from './effects'
import type { Crop } from './crop'
import { clamp } from './motion'
import { tr } from './i18n'
const props = defineProps<{
  src: string
  existing?: LayerMark
  crop?: Crop
  space: boolean
  paint?: 0 | 1
}>()
const emit = defineEmits<{ apply: [rings: Point[][]]; cancel: []; error: [] }>()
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
function undo(redo = false) {
  if (!gesture) step(redo)
}
function invert() {
  if (gesture || !original) return
  remember()
  for (let i = 0; i < region.length; i++) region[i] = 1 - region[i]
  draw()
}
function at(e: PointerEvent): Point {
  const rect = canvas.value!.getBoundingClientRect()
  return [
    clamp(Math.floor(((e.clientX - rect.left) * w) / rect.width), 0, w - 1),
    clamp(Math.floor(((e.clientY - rect.top) * h) / rect.height), 0, h - 1),
  ]
}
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
function move(e: PointerEvent) {
  if (!original) return
  const p = at(e)
  cursor.value = p
  painting.value = e.altKey || e.shiftKey || props.paint !== undefined
  if (!gesture || e.pointerId !== gesture.id) return
  const g = gesture
  if (g.paint !== undefined) {
    const dx = p[0] - g.last[0],
      dy = p[1] - g.last[1]
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (radius.value * 0.4)))
    for (let j = 1; j <= steps; j++) {
      const x = Math.round(g.last[0] + (dx * j) / steps),
        y = Math.round(g.last[1] + (dy * j) / steps)
      for (let v = -radius.value; v <= radius.value; v++) {
        if (y + v < 0 || y + v >= h) continue
        const span = Math.floor(Math.sqrt(radius.value ** 2 - v * v))
        region.fill(
          g.paint,
          (y + v) * w + Math.max(0, x - span),
          (y + v) * w + Math.min(w, x + span + 1),
        )
      }
    }
  } else {
    tolerance.value = clamp(Math.round(g.tolerance + e.clientX - g.clientX), 0, 255)
    region.set(contiguous(original, g.start[0], g.start[1], tolerance.value, alphaOnly))
  }
  g.last = p
  draw()
}
function stop(e: PointerEvent) {
  if (gesture?.id !== e.pointerId) return
  gesture = undefined
  if (e.type === 'pointercancel') undo()
}
function brush(e: WheelEvent) {
  if (!e.altKey && !e.shiftKey) return
  e.stopPropagation()
  e.preventDefault()
  radius.value = clamp(radius.value - 2 * Math.sign(e.deltaY || e.deltaX), 2, 80)
}
function apply() {
  if (gesture || !hasMask.value) return
  const rings = outlines(region, w, h).map((r) =>
    r.map(([x, y]): Point => [x * ratio + ox, y * ratio + oy]),
  )
  if (rings.length) emit('apply', rings)
  else hasMask.value = false
}
defineExpose({ invert, apply, undo, canUndo, canRedo, hasMask, tolerance })
</script>
<template>
  <div class="wand-stage" @dblclick.stop @contextmenu.stop.prevent @wheel="brush">
    <canvas
      :width="w"
      :height="h"
      ref="canvas"
      :aria-label="tr('wand')"
      @pointerdown="start"
      @pointermove="move"
      @pointerleave="cursor = undefined"
      @pointerup="stop"
      @pointercancel="stop"
      @lostpointercapture="stop"
    />
    <svg v-if="cursor && painting" viewBox="0 0 960 540">
      <circle
        :cx="cursor[0]"
        :cy="cursor[1]"
        :r="radius"
        fill="none"
        stroke="#101720"
        stroke-width="2"
      />
      <circle :cx="cursor[0]" :cy="cursor[1]" :r="radius" fill="none" stroke="white" />
    </svg>
  </div>
</template>
<style scoped>
.wand-stage,
.wand-stage canvas,
.wand-stage svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: none;
}
.wand-stage svg {
  pointer-events: none;
}
</style>
