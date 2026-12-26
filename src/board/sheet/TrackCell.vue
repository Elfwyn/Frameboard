<script setup lang="ts">
import { tr } from '@/app/i18n'
import { computed, ref, watch } from 'vue'
import { useTransport } from '@/playback/transport'
import { clamp } from '@/project/timeline/motion'
import { stamp } from '@/project/timeline/time'

const props = defineProps<{
  start: number
  end: number
  row: number
  follow: boolean
  markers?: number[]
}>()
const { peaks, length, time, playing, seek, play, index, pause } = useTransport()
const active = computed(() => index.value === props.row)
const accessibleTime = computed(() => clamp(time.value, props.start, props.end))
const height = computed(() => props.end - props.start)
const position = computed(() => 100 * clamp((time.value - props.start) / height.value, 0, 1))
const lane = ref<HTMLElement>()
const beats = computed(() => {
  const m = props.markers ?? []
  let lo = 0,
    hi = m.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (m[mid] < props.start) lo = mid + 1
    else hi = mid
  }
  const found: number[] = []
  while (lo < m.length && m[lo] < props.end) found.push(m[lo++])
  return found
})
const waveform = computed(() => {
  const data = peaks.value
  if (!data) return ''
  let d = ''
  // Same drawing height per row. Each band covers its own slice of the song.
  for (let y = 0; y < 240; y += 2) {
    const from = Math.floor((props.start + (height.value * y) / 240) * 500)
    const to = Math.min(
      data.length,
      Math.max(from + 1, Math.floor((props.start + (height.value * (y + 2)) / 240) * 500)),
    )
    let peak = 0
    for (let i = from; i < to; i++) peak = Math.max(peak, data[i])
    if (peak) {
      const size = Math.round(Math.sqrt(peak / 255) * 35)
      d += 'M' + (60 - size) + ' ' + (y + 1) + 'h' + 2 * size
    }
  }
  return d
})
/**
 * Convert pointer height to scene time.
 * @param e - Originating user interface event.
 * @returns The requested position in seconds.
 */
function at(e: MouseEvent) {
  const box = lane.value!.getBoundingClientRect()
  return props.start + height.value * clamp((e.clientY - box.top) / box.height, 0, 1)
}
let pointer: number | undefined,
  resume = false
/**
 * Capture the pointer and suspend playback for seeking.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function startDrag(e: PointerEvent) {
  if (e.button !== 0 || pointer !== undefined) return
  pointer = e.pointerId
  lane.value!.focus({ preventScroll: true })
  lane.value!.setPointerCapture(e.pointerId)
  resume = playing.value
  if (resume) pause()
  seek(at(e))
}
/**
 * Update the playhead during a scene scrub.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function drag(e: PointerEvent) {
  if (e.pointerId === pointer) seek(at(e))
}
/**
 * End scrubbing and restore playback when appropriate.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function finish(e: PointerEvent) {
  if (e.pointerId !== pointer) return
  pointer = undefined
  if (resume) void play()
}
watch(
  () => props.follow && active.value && playing.value,
  (follow) => {
    if (!follow || !lane.value) return
    const box = lane.value.getBoundingClientRect()
    if (box.top < 60 || box.bottom > window.innerHeight - 12) {
      lane.value.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
  },
  { flush: 'post', immediate: true },
)
</script>
<template>
  <div
    ref="lane"
    class="lane"
    :class="{ active }"
    role="slider"
    aria-orientation="vertical"
    :aria-label="tr('trackFrom') + ' ' + stamp(start)"
    :aria-valuemin="start"
    :aria-valuemax="end"
    :aria-valuenow="accessibleTime"
    tabindex="0"
    :title="tr('seekHint')"
    @pointerdown.prevent="startDrag"
    @pointermove="drag"
    @pointerup="finish"
    @lostpointercapture="finish"
    @dblclick.prevent="play(at($event))"
    @keydown.down.prevent="seek(clamp(time, start, end) + 0.05)"
    @keydown.up.prevent="seek(clamp(time, start, end) - 0.05)"
    @keydown.enter.prevent="play(clamp(time, start, end))"
  >
    <div
      v-if="end > length"
      class="silence"
      :style="{ top: 100 * clamp((length - start) / height, 0, 1) + '%' }"
    />
    <svg viewBox="0 0 100 240" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M60 0V240" stroke="#7e8d9f" stroke-width=".8" />
      <path :d="waveform" :stroke="active ? '#274f83' : '#5b7189'" stroke-width="1.7" />
      <path
        v-for="i in 19"
        :key="i"
        :d="'M0 ' + i * 12 + 'h' + (i % 5 === 0 ? 13 : 6)"
        stroke="#85847c"
        stroke-width=".85"
      />
    </svg>
    <span
      v-for="beat in beats"
      :key="beat"
      class="beat"
      :style="{ top: (100 * (beat - start)) / height + '%' }"
    />
    <span class="time-start">{{ stamp(start) }}</span>
    <span v-if="active" class="needle" :style="{ top: position + '%' }" />
  </div>
</template>
<style scoped>
.lane {
  position: absolute;
  inset: 0;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
  outline-offset: -2px;
}
.lane.active {
  background: #e5e9e84a;
}
.lane svg {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.silence {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(135deg, #5854460e 0 1px, transparent 1px 6px);
}
.time-start {
  position: absolute;
  top: 3px;
  left: 2px;
  font: 10px var(--mono);
  color: #54554e;
  background: #fffef5db;
  padding: 0 2px;
}
.beat {
  position: absolute;
  inset-inline: 0;
  border-top: 2px solid #087668;
  pointer-events: none;
}
.needle {
  position: absolute;
  background: var(--red);
  height: 2px;
  left: 0;
  right: 0;
  transform: translateY(-1px);
  z-index: 2;
  box-shadow: 0 0 2px white;
}
.needle:before {
  content: '';
  position: absolute;
  top: -4px;
  left: 0;
  border-left: 8px solid var(--red);
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
}
</style>
