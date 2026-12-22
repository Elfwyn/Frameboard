<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { number, sceneImage, type Scene } from './model'
import { tr } from './i18n'
import { clamp } from './motion'
import { stamp, seconds } from './time'
import { useTransport } from './transport'
import SceneThumb from './SceneThumb.vue'

const emit = defineEmits<{ jump: [index: number] }>()
const props = defineProps<{ scenes: Scene[] }>()
const { timing, seek, playing, index: soundIndex } = useTransport()
const count = computed(() => props.scenes.length)

const list = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const height = ref(0)
const capacity = ref(1)
const first = ref(0)
const current = ref(0)
const hover = ref(-1)
const previewY = ref(0)
const target = ref<number>()
const last = computed(() => Math.max(0, count.value - capacity.value))
const tiles = computed(() => props.scenes.slice(first.value, first.value + capacity.value))
const enlarged = computed(() => props.scenes[hover.value])
const slots = computed(() => Math.min(count.value, Math.max(1, Math.floor(height.value / 6))))
const samples = computed(() =>
  Array.from(
    { length: slots.value },
    (_, k) => props.scenes[Math.round((k * (count.value - 1)) / Math.max(1, slots.value - 1))],
  ),
)
const tileHeight = computed(() => height.value / capacity.value)
const visible = (i: number) => i >= first.value && i < first.value + capacity.value
const bound = (i: number) => clamp(i, 0, count.value - 1)
const row = (i: number) => document.getElementById('row-' + props.scenes[i]?.id)
let capture: number | undefined
let frame = 0
let observer: ResizeObserver
let marked: HTMLElement | null = null
let flashTimer = 0

function center(i: number) {
  first.value = clamp(i - Math.floor(capacity.value / 2), 0, last.value)
}
// Rows have different heights. Locate the row at the centre of the viewport
// without measuring every drawing on every scroll event.
function update() {
  frame = 0
  if (!count.value || capture !== undefined) return
  const middle = window.innerHeight / 2
  let low = 0,
    high = count.value - 1
  while (low < high) {
    const mid = Math.floor((high + low) / 2)
    if ((row(mid)?.getBoundingClientRect().bottom ?? Infinity) <= middle) low = mid + 1
    else high = mid
  }
  if (target.value !== undefined) {
    const box = row(target.value)?.getBoundingClientRect()
    if (!box || box.bottom < 55 || box.top > window.innerHeight) target.value = undefined
  }
  current.value =
    target.value ??
    (window.scrollY <= 1
      ? 0
      : window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1
        ? count.value - 1
        : low)
  if (hover.value < 0 && !visible(current.value)) center(current.value)
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(update)
}
function resize() {
  const box = list.value!.getBoundingClientRect()
  if (!box.height) return
  const fit = Math.max(1, Math.floor(box.height / ((box.width * 9) / 16 + 5)))
  if (height.value === box.height && capacity.value === fit) {
    schedule()
    return
  }
  height.value = box.height
  capacity.value = fit
  first.value = Math.min(first.value, last.value)
  hover.value = -1
  schedule()
}
function peek(i: number, y?: number) {
  hover.value = bound(i)
  previewY.value =
    y ?? list.value!.getBoundingClientRect().top + (hover.value - first.value + 0.5) * tileHeight.value
}
function hide() {
  if (capture === undefined) {
    hover.value = -1
    if (!visible(current.value)) center(current.value)
  }
}
function clearFlash() {
  window.clearTimeout(flashTimer)
  marked?.classList.remove('jumped')
  marked = null
}
function jump(i: number) {
  i = bound(i)
  const el = row(i)
  if (!el) return
  emit('jump', i)
  target.value = current.value = i
  if (!visible(i)) center(i)
  seek(timing.value.shots[i].start)
  if (i === 0) window.scrollTo({ top: 0, behavior: 'instant' })
  else el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
  clearFlash()
  marked = el
  el.classList.add('jumped')
  flashTimer = window.setTimeout(clearFlash, 1100)
}
function resetNumber() {
  if (input.value) input.value.value = number(current.value)
}
function byNumber() {
  const el = input.value!
  if (el.value.trim() && Number.isInteger(Number(el.value))) jump(Number(el.value) - 1)
  el.blur()
}
function keyboard(e: KeyboardEvent) {
  const at = hover.value >= 0 ? hover.value : current.value
  let i = at
  switch (e.key) {
    case 'Home':
      i = 0
      break
    case 'End':
      i = count.value - 1
      break
    case 'PageUp':
      i -= capacity.value
      break
    case 'PageDown':
      i += capacity.value
      break
    case 'ArrowUp':
      i--
      break
    case 'ArrowDown':
      i++
      break
    case 'Enter':
      jump(at)
      break
    case 'Escape':
      hide()
      return
    default:
      return
  }
  e.preventDefault()
  i = bound(i)
  if (!visible(i)) center(i)
  peek(i)
}
let wheelDelta = 0
function wheel(e: WheelEvent) {
  if (e.ctrlKey || !last.value || !e.deltaY || capture !== undefined) return
  e.preventDefault()
  wheelDelta += e.deltaMode ? e.deltaY * 32 : e.deltaY
  if (Math.abs(wheelDelta) < 30) return
  const step = Math.sign(wheelDelta)
  wheelDelta = 0
  const offset = hover.value < 0 ? 0 : hover.value - first.value
  first.value = clamp(first.value + step, 0, last.value)
  peek(first.value + offset)
}
function scrub(e: PointerEvent) {
  if (e.pointerType === 'touch' && capture === undefined) return
  const box = list.value!.getBoundingClientRect()
  const fraction = clamp((e.clientY - box.top) / box.height, 0, 1)
  const i = bound(Math.floor(fraction * count.value))
  // Match the tile beside the pointer so that moving left selects the same scene.
  first.value = clamp(
    i - Math.min(capacity.value - 1, Math.floor(fraction * capacity.value)),
    0,
    last.value,
  )
  peek(i, e.clientY)
  if (capture === e.pointerId) {
    current.value = i
    row(i)?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
  }
}
function begin(e: PointerEvent) {
  if (e.button !== 0 || capture !== undefined) return
  capture = e.pointerId
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  scrub(e)
}
function release(e: PointerEvent) {
  if (capture !== e.pointerId) return
  capture = undefined
  if (e.type === 'pointerup' && hover.value >= 0) jump(hover.value)
  else schedule()
  if (e.pointerType === 'touch') hide()
}
watch(
  () => props.scenes.map((s) => s.id).join('/'),
  () => {
    target.value = undefined
    hover.value = -1
    first.value = Math.min(first.value, last.value)
    current.value = bound(current.value)
    schedule()
  },
  { flush: 'post' },
)
watch([playing, soundIndex], ([isPlaying, i]) => {
  if (isPlaying && i >= 0 && i < count.value) {
    target.value = i
    schedule()
  }
})
onMounted(() => {
  observer = new ResizeObserver(resize)
  observer.observe(list.value!)
  const sheet = document.querySelector('.sheet-inner')
  if (sheet) observer.observe(sheet)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('blur', hide)
  resize()
})
onUnmounted(() => {
  observer.disconnect()
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('blur', hide)
  clearFlash()
})
</script>
<template>
  <nav
    class="scene-rail"
    data-help="rail"
    :aria-label="tr('sceneRail')"
    @pointerleave="hide"
    @wheel="wheel"
  >
    <label class="rail-counter" :title="tr('jumpNumber')" @pointerenter="hide">
      <input
        ref="input"
        type="text"
        inputmode="numeric"
        :aria-label="tr('jumpNumber')"
        :value="number(current)"
        :style="{ width: Math.max(2, String(count).length) + 0.5 + 'ch' }"
        @focus="input?.select()"
        @keydown.enter.prevent="byNumber"
        @keydown.esc="input?.blur()"
        @blur="resetNumber"
      />
      <span>/ {{ count }}</span>
    </label>
    <div class="rail-body">
      <div
        ref="list"
        class="rail-tiles"
        tabindex="0"
        role="listbox"
        :aria-label="tr('scenes')"
        :aria-activedescendant="'rail-' + (hover < 0 ? current : hover)"
        @keydown="keyboard"
        @blur="hide"
      >
        <button
          v-for="(s, k) in tiles"
          :key="k"
          tabindex="-1"
          role="option"
          :id="'rail-' + (first + k)"
          :aria-selected="current === first + k"
          :aria-label="number(first + k) + ' ' + s.title"
          class="rail-tile"
          :class="{ pointed: first + k === hover }"
          :style="{ height: tileHeight + 'px' }"
          @pointerenter="peek(first + k)"
          @mousedown.prevent
          @focus="peek(first + k)"
          @click="jump(first + k)"
        >
          <SceneThumb :scene="s" :scenes="scenes" />
          <b>{{ number(first + k) }}</b>
        </button>
      </div>
      <div
        v-if="last"
        class="rail-map"
        :aria-label="tr('railMap')"
        role="presentation"
        @pointermove="scrub"
        @pointerenter="scrub"
        @pointerdown.prevent="begin"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
      >
        <span v-for="s of samples" :key="s.id">
          <img v-if="s.image" :src="sceneImage(s)" draggable="false" alt="" />
        </span>
        <i
          class="rail-window"
          :style="{ top: (100 * first) / count + '%', height: (100 * capacity) / count + '%' }"
        />
        <i class="rail-current" :style="{ top: (100 * (current + 0.5)) / count + '%' }" />
      </div>
    </div>
    <div v-if="enlarged" class="rail-peek" :style="{ '--at': previewY + 'px' }">
      <SceneThumb :scene="enlarged" :scenes="scenes" />
      <div class="peek-info">
        <b>{{ number(hover) }}</b>
        <strong>{{ enlarged.title || tr('untitled') }}</strong>
        <span>{{ stamp(timing.shots[hover].start) }} · {{ seconds(enlarged.duration) }} s</span>
      </div>
    </div>
  </nav>
</template>
<style scoped>
.scene-rail {
  position: fixed;
  inset: var(--ribbon-height) 0 0 auto;
  z-index: 7;
  width: var(--rail-width);
  display: flex;
  flex-direction: column;
  background: #efeee8;
  border-left: 1px solid #bbbcb7;
  box-shadow: -2px 0 8px #2c302916;
  user-select: none;
  font: 500 12px var(--mono);
}
.rail-counter {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 40px;
  color: #686960;
}
.rail-counter input {
  background: #fffef8;
  border: 1px solid #c7cac3;
  border-radius: 4px;
  box-sizing: content-box;
  text-align: center;
  padding: 3px 4px;
  color: #9e2925;
  font-weight: 600;
}
.rail-counter input:focus {
  outline: 2px solid #247a70;
}
.rail-body {
  display: flex;
  flex: 1;
  min-height: 0;
  padding: 0 0 5px 5px;
  gap: 5px;
}
.rail-tiles {
  width: calc(100% - 25px);
  min-height: 0;
  margin-inline: auto;
  outline-offset: 1px;
}
.rail-tiles:focus-visible {
  outline: 2px solid #247a70;
}
.rail-tile {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rail-tile .scene-thumb {
  border-radius: 3px;
  box-shadow: 0 0 0 1px #28292321;
}
.rail-tile b {
  position: absolute;
  left: 2px;
  bottom: 4px;
  color: white;
  font-size: 11px;
  padding: 1px 4px;
  border-radius: 2px;
  background: #1a1b1edb;
}
.rail-tile[aria-selected='true'] .scene-thumb {
  box-shadow: 0 0 0 2px var(--red);
}
.rail-tile[aria-selected='true'] b {
  background: var(--red);
}
.rail-tile.pointed .scene-thumb {
  box-shadow: 0 0 0 2px #248275;
}
.rail-tile.pointed b {
  background: #126258;
}
.rail-map {
  display: flex;
  flex-direction: column;
  position: relative;
  width: 20px;
  cursor: crosshair;
  touch-action: none;
  background: #797972;
}
.rail-map > * {
  pointer-events: none;
}
.rail-map span {
  min-height: 0;
  flex: 1;
  opacity: 0.65;
}
.rail-map img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.rail-window,
.rail-current {
  position: absolute;
  left: 0;
  right: 0;
}
.rail-window {
  min-height: 2px;
  background: #dafaf736;
  outline: 2px solid #216d65;
  box-shadow: inset 0 0 0 1px white;
}
.rail-current {
  height: 3px;
  transform: translateY(-50%);
  background: var(--red);
  box-shadow: 0 0 0 1px white;
}
.rail-peek {
  --width: min(268px, 42vw, 75dvh);
  --half: calc(var(--width) * 0.28125 + 34px);
  position: absolute;
  right: calc(100% + 10px);
  width: var(--width);
  top: clamp(var(--half), var(--at), calc(100% - var(--half)));
  transform: translateY(-50%);
  padding: 5px;
  background: var(--paper);
  box-shadow:
    0 5px 22px #151a2440,
    0 0 0 1px #26282226;
  border-radius: 6px;
  overflow: hidden;
  pointer-events: none;
}
.peek-info {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 2px 10px;
  padding: 8px 5px 3px;
}
.peek-info b {
  grid-row: span 2;
  color: #126258;
  font-size: 20px;
}
.peek-info strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font:
    600 14px 'Inter Variable',
    sans-serif;
}
.peek-info span {
  color: #62625d;
}
@media (max-width: 639px) {
  .scene-rail {
    display: none;
  }
}
@media (max-width: 800px) {
  .rail-counter {
    font-size: 11px;
  }
  .rail-tile b {
    font-size: 10px;
  }
}
</style>
