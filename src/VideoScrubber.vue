<script setup lang="ts">
import { helpTopic } from './help'
import { control } from './localApi'
import { inject, computed, watch, ref, shallowRef, onMounted, onUnmounted, reactive } from 'vue'
import { tr, errorText } from './i18n'
import { addImage, type Concept } from './model'
import { frameDetails, timecode, frames, inspect, indexAt, closeClip, type Clip } from './video'
import { clamp } from './motion'
import { useClipPlayback } from './clipPlayback'

const api = inject(control, null)
const props = defineProps<{ clip: Clip; items: Concept[]; target?: number; canBrowse: boolean }>()
const emit = defineEmits<{ grab: [item: Concept]; close: []; browse: [] }>()
const source = shallowRef<Awaited<ReturnType<typeof inspect>>>({
  times: new Float64Array(0),
  offset: 0,
  chapters: [],
  transport: false,
})
const times = computed(() => source.value.times)
const lastPreview = ref('')
const last = computed(() => times.value.length - 1)
const end = computed(() => times.value[last.value] || 0)
const current = ref(0)
const us = computed(() => times.value[current.value] || 0)
const chapters = computed(() => source.value.chapters)
const activeChapter = computed(() => chapters.value.findLastIndex((c) => c.frame <= current.value))
function chapterName(i: number) {
  const label = tr('chapterN', { n: String(i + 1) })
  const name = chapters.value[i].name
  return name ? label + ' · ' + name : label
}
function jumpChapter(i: number) {
  const c = chapters.value[i]
  if (c) move(c.frame)
}
const chapterSelect = ref<{ blur: () => void }>()
// Keep the open list inside the webview so the system theme cannot override its contrast.
const chapterOptions = computed(() =>
  chapters.value.map((ch, i) => ({
    value: i,
    label: chapterName(i) + ' · ' + timecode(ch.us).slice(0, -4),
  })),
)
const cache = reactive(new Map<number, string>())
const strip = computed(() => Array.from({ length: 9 }, (_, i) => current.value + i - 4))
const captured = computed(() => {
  const set = new Set<number>()
  for (const { video: v } of props.items) {
    if (
      v &&
      v.file === props.clip.file &&
      v.bytes === props.clip.bytes &&
      (!v.relative || !props.clip.relative || v.relative === props.clip.relative) &&
      times.value[v.frame - 1] === v.timeUs
    )
      set.add(v.frame - 1)
  }
  return set
})
const saved = computed(() => captured.value.has(current.value))
const saving = ref(false)
const failed = ref('')
const dragging = ref(false)
const hover = ref<number>()
const busy = ref(false)
let disposed = false
let revision = 0
const { playing, buffering, pause, play } = useClipPlayback(
  props.clip.token,
  source,
  current,
  cache,
  failed,
)
watch(helpTopic, (topic) => {
  if (topic && playing.value) togglePlayback()
})
function togglePlayback() {
  if (playing.value) {
    pause()
    void update()
    return
  }
  if (saving.value || !cache.has(current.value)) return
  revision++
  play()
}

// Coalesce timeline drags. A short region around the resting point stays decoded
// so stepping back and forth across a cut needs no additional disk access.
async function update() {
  revision++
  if (busy.value || disposed || !times.value.length) return
  busy.value = true
  try {
    while (!disposed && !playing.value) {
      const target = current.value
      const version = revision
      const fast = dragging.value
      const start = fast ? target : Math.max(0, target - 7)
      const length = fast ? 1 : Math.min(15, last.value - start + 1)
      if (
        cache.has(target) &&
        (fast || strip.value.every((i) => i < 0 || i > last.value || cache.has(i)))
      )
        break
      try {
        const batch = await frames(props.clip.token, source.value, start, length)
        if (disposed || playing.value) return
        if (batch.has(target) && !cache.has(current.value)) lastPreview.value = batch.get(target)!
        for (const [index, url] of batch) cache.set(index, url)
        for (const index of cache.keys()) if (Math.abs(index - current.value) > 22) cache.delete(index)
        if (version === revision && !cache.has(target)) throw Error('ERR:videoIndex')
      } catch (e) {
        if (!disposed && version === revision) failed.value = errorText(e)
      }
      if (version === revision) break
    }
  } finally {
    busy.value = false
  }
}
function move(i: number) {
  if (last.value < 0 || !Number.isFinite(i)) return
  pause()
  failed.value = ''
  if (cache.has(current.value)) lastPreview.value = cache.get(current.value)!
  current.value = clamp(Math.round(i), 0, last.value)
  void update()
}
function step(n: number) {
  move(current.value + n)
}
function wheel(e: WheelEvent) {
  const sign = Math.sign(e.deltaY || e.deltaX)
  if (sign) step(sign * (e.shiftKey ? 10 : 1))
}
function startDrag() {
  pause()
  dragging.value = true
}
function scrub(e: Event) {
  move(indexAt(times.value, (e.target as HTMLInputElement).valueAsNumber))
}
function finish() {
  if (!dragging.value) return
  dragging.value = false
  void update()
}
function trackHover(e: PointerEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  hover.value = clamp((e.clientX - rect.left) / rect.width, 0, 1)
}
function jump(e: Event, byTime = false) {
  const input = e.target as HTMLInputElement
  const txt = input.value.trim().replace(',', '.')
  if (byTime && /^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(txt)) {
    const seconds = txt.split(':').reduce((n, s) => n * 60 + Number(s), 0)
    move(indexAt(times.value, Math.round(seconds * 1e6)))
  } else if (!byTime && /^\d+$/.test(txt)) move(+txt - 1)
  input.value = byTime ? timecode(us.value, 6) : String(current.value + 1)
}
async function shareVideo() {
  if (!api || saving.value) return
  saving.value = true
  failed.value = ''
  try {
    await api.shareVideo(props.clip, source.value)
  } catch {
    failed.value = tr('videoError')
  } finally {
    saving.value = false
  }
}
async function grab() {
  if (playing.value) pause()
  const index = current.value
  if (disposed || saving.value || !cache.has(index) || saved.value) return
  saving.value = true
  failed.value = ''
  try {
    const png = (await frames(props.clip.token, source.value, index, 1, true)).get(index)
    if (!png) throw Error('ERR:videoIndex')
    const image = await addImage(png)
    emit('grab', { id: crypto.randomUUID(), image, ...frameDetails(props.clip, source.value, index) })
  } catch (e) {
    failed.value = errorText(e)
  } finally {
    saving.value = false
  }
}
function key(e: KeyboardEvent) {
  if (e.target instanceof Element && e.target.closest('.chapter-select,.chapter-options')) return
  if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return
  if (e.metaKey || e.ctrlKey || e.altKey) return
  switch (e.code) {
    case 'ArrowLeft':
    case 'Comma':
      step(e.shiftKey ? -10 : -1)
      break
    case 'ArrowRight':
    case 'Period':
      step(e.shiftKey ? 10 : 1)
      break
    case 'KeyK':
      if (!e.repeat) togglePlayback()
      break
    case 'PageUp':
      jumpChapter(activeChapter.value - 1)
      break
    case 'PageDown':
      jumpChapter(activeChapter.value + 1)
      break
    case 'Home':
      move(0)
      break
    case 'End':
      move(last.value)
      break
    case 'Space':
    case 'Enter':
      if (!e.repeat) void grab()
      break
    default:
      return
  }
  e.preventDefault()
  e.stopPropagation()
}
onMounted(async () => {
  window.addEventListener('keydown', key, true)
  window.addEventListener('pointerup', finish)
  window.addEventListener('pointercancel', finish)
  try {
    source.value = await inspect(props.clip.token)
    if (!disposed) move(props.target ?? 0)
  } catch (e) {
    if (!disposed) failed.value = errorText(e)
  }
})
onUnmounted(() => {
  disposed = true
  window.removeEventListener('keydown', key, true)
  window.removeEventListener('pointerup', finish)
  window.removeEventListener('pointercancel', finish)
  void closeClip(props.clip.token).catch(() => {})
})
</script>
<template>
  <q-dialog :model-value="true" maximized :persistent="saving" @hide="emit('close')">
    <div
      class="scrubber"
      data-help-screen="mark"
      @wheel.prevent.stop="wheel"
      @dragover.prevent
      @drop.prevent
    >
      <div class="clip-title">
        <q-btn
          v-if="canBrowse"
          flat
          round
          class="browse-titles"
          icon="folder_open"
          :disable="saving"
          :title="tr('folderVideos')"
          :aria-label="tr('folderVideos')"
          @click="emit('browse')"
        />
        <q-icon v-else name="movie" size="21px" />
        <b :title="clip.relative || clip.file">{{ clip.file }}</b>
        <div v-if="chapters.length" class="chapter-controls" data-help="import" @wheel.stop>
          <q-btn
            flat
            round
            icon="skip_previous"
            :aria-label="tr('prevChapter')"
            :title="tr('prevChapter')"
            :disable="activeChapter <= 0"
            @click="jumpChapter(activeChapter - 1)"
          />
          <q-select
            ref="chapterSelect"
            class="chapter-select"
            dark
            dense
            borderless
            behavior="menu"
            popup-content-class="chapter-options"
            options-selected-class="chapter-current"
            :aria-label="tr('chapters')"
            :model-value="chapterOptions[activeChapter] ?? null"
            :display-value="chapterOptions[activeChapter]?.label ?? tr('chapters')"
            :options="chapterOptions"
            @update:model-value="jumpChapter($event.value)"
            @popup-hide="chapterSelect?.blur()"
          />
          <q-btn
            flat
            round
            icon="skip_next"
            :aria-label="tr('nextChapter')"
            :title="tr('nextChapter')"
            :disable="activeChapter >= chapters.length - 1"
            @click="jumpChapter(activeChapter + 1)"
          />
        </div>
        <span>{{ tr('capturedCount', { n: String(captured.size) }) }}</span>
        <q-btn
          round
          flat
          icon="close"
          :disable="saving"
          :aria-label="tr('close')"
          @click="emit('close')"
        />
      </div>
      <div class="clip-preview" :class="{ playable: last > 0 }" @click="togglePlayback">
        <img
          v-if="cache.get(current) || lastPreview"
          :src="cache.get(current) || lastPreview"
          :data-loaded="cache.has(current)"
          :alt="tr('frameNumber', { n: String(current + 1) })"
          draggable="false"
        />
        <div v-if="failed" class="clip-error" role="alert">{{ failed }}</div>
        <div
          v-else-if="buffering || !cache.has(current)"
          class="clip-loading"
          :class="{ pending: lastPreview }"
        >
          <q-spinner size="24px" /> {{ last < 0 ? tr('indexingVideo') : timecode(us) }}
        </div>
      </div>
      <div v-if="last >= 0" class="clip-panel">
        <div class="filmstrip">
          <template v-for="i in strip" :key="i">
            <button
              v-if="i >= 0 && i <= last"
              :aria-label="tr('frameNumber', { n: String(i + 1) })"
              :class="{ active: i === current }"
              :title="timecode(times[i], 6)"
              @click="move(i)"
            >
              <img v-if="cache.get(i)" :src="cache.get(i)" draggable="false" alt="" />
              <span>{{ i + 1 }}</span><q-icon v-if="captured.has(i)" name="check_circle" />
            </button>
            <div v-else></div>
          </template>
        </div>
        <div v-if="chapters.length" class="chapter-track">
          <button
            v-for="(ch, i) in chapters"
            :key="ch.frame"
            :title="chapterName(i) + ' · ' + timecode(ch.us)"
            :aria-label="chapterName(i)"
            :class="{ active: i === activeChapter }"
            :style="{ left: (end ? (100 * ch.us) / end : 0) + '%' }"
            @click="jumpChapter(i)"
          ></button>
        </div>
        <div class="clip-seek" @pointermove="trackHover" @pointerleave="hover = undefined">
          <div class="ruler">
            <i :style="{ width: (end ? (100 * us) / end : 0) + '%' }"></i>
            <span
              v-for="i in captured"
              :key="i"
              :style="{ left: (end ? (100 * times[i]) / end : 0) + '%' }"
            ></span>
          </div>
          <input
            type="range"
            min="0"
            :max="end || 1"
            step="1"
            :value="us"
            :aria-label="tr('videoTimeline')"
            :aria-valuetext="timecode(us, 6)"
            @pointerdown="startDrag"
            @input="scrub"
            @change="finish"
          />
          <output v-if="hover !== undefined" :style="{ left: clamp(100 * hover, 7, 93) + '%' }">{{
            timecode(Math.round(hover * end))
          }}</output>
        </div>
        <div class="clip-controls">
          <div class="position">
            <q-btn
              round
              flat
              class="clip-play"
              :disable="saving || !cache.has(current) || current >= last"
              :icon="playing ? 'pause' : 'play_arrow'"
              :aria-label="tr(playing ? 'pauseClip' : 'playClip')"
              :title="tr(playing ? 'pauseClip' : 'playClip')"
              :aria-pressed="playing"
              @click="togglePlayback"
            />
            <input
              class="clip-time"
              @pointerdown="pause"
              :aria-label="tr('videoTime')"
              :value="timecode(us, 6)"
              @focus="($event.target as HTMLInputElement).select()"
              @change="jump($event, true)"
              @keydown.enter="($event.target as HTMLInputElement).blur()"
            />
            <span>/ {{ timecode(end) }}</span>
          </div>
          <div class="stepping">
            <q-btn
              flat
              round
              icon="chevron_left"
              :disable="current === 0"
              :aria-label="tr('previous')"
              @click="step(-1)"
            />
            <input
              class="frame-number"
              @pointerdown="pause"
              inputmode="numeric"
              :aria-label="tr('videoFrame')"
              :value="current + 1"
              @focus="($event.target as HTMLInputElement).select()"
              @change="jump($event)"
              @keydown.enter="($event.target as HTMLInputElement).blur()"
            />
            <span>/ {{ last + 1 }}</span>
            <q-btn
              flat
              round
              icon="chevron_right"
              :disable="current === last"
              :aria-label="tr('next')"
              @click="step(1)"
            />
          </div>
          <q-btn
            class="grab"
            no-caps
            unelevated
            :loading="saving"
            :disable="!cache.has(current) || saved"
            :icon="saved ? 'check' : 'o_add_photo_alternate'"
            :label="saved ? tr('grabbed') : tr('grabFrame')"
            @click="grab"
          />
        </div>
        <div v-if="api?.mode.value === 'write'" class="text-center q-mt-xs">
          <q-btn
            dense
            no-caps
            outline
            :disable="saving || api.switching.value || !times.length"
            :label="tr(api.videoKey.value === clip.token ? 'apiUnshareVideo' : 'apiShareVideo')"
            @click="shareVideo"
          />
        </div>
        <div class="scrub-help">{{ tr('scrubHelp') }}</div>
      </div>
    </div>
  </q-dialog>
</template>
<style scoped>
.scrubber {
  display: flex;
  flex-direction: column;
  background: #161717;
  color: #fff;
  user-select: none;
  overflow: hidden;
}
.clip-title,
.clip-loading,
.clip-controls,
.position,
.stepping {
  display: flex;
  align-items: center;
}
.clip-title {
  gap: 12px;
  padding: 8px 20px;
  font-size: 14px;
}
.clip-title b {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.clip-title span {
  color: #d8d6cc;
  font-size: 13px;
}
.clip-title .q-btn {
  color: white;
}
.chapter-controls {
  display: flex;
  align-items: center;
  gap: 3px;
}
.chapter-select {
  max-width: 32vw;
  padding: 0 9px;
  border: 1px solid #ffffff3d;
  border-radius: 4px;
  color: #fffcf0;
  background: #252625;
  font-size: 13px;
  cursor: pointer;
  text-overflow: ellipsis;
}
.chapter-select :deep(.q-field__control),
.chapter-select :deep(.q-field__marginal) {
  height: 32px;
  min-height: 32px;
}
.chapter-select :deep(.q-field__native) {
  flex-wrap: nowrap;
  min-height: 32px;
  padding: 0;
}
.chapter-select :deep(.q-field__native span) {
  color: #fffcf0;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
:global(.q-menu.chapter-options) {
  color-scheme: dark;
  background: #252625;
  color: #fffcf0;
  border: 1px solid #525451;
  border-radius: 5px;
  padding: 4px;
}
:global(.chapter-options .q-item) {
  color: #fffcf0;
  font-size: 13px;
}
:global(.chapter-options .q-item.chapter-current) {
  background: #404540;
  color: #fff;
  font-weight: 600;
}
:global(.chapter-options .q-item:hover),
:global(.chapter-options .q-item.q-manual-focusable--focused) {
  background: #505550;
  color: #fff;
}
.chapter-track {
  position: relative;
  margin: 0 8px;
  height: 16px;
}
.chapter-track button {
  position: absolute;
  height: 19px;
  width: 16px;
  transform: translateX(-50%);
  z-index: 1;
}
.chapter-track button::before {
  content: '';
  display: block;
  margin: auto;
  border: 6px solid transparent;
  border-top: 9px solid #465763;
  transform: translateY(6px);
  width: 0;
}
.chapter-track button:is(.active, :hover)::before {
  border-top-color: var(--red);
}
.chapter-track + .clip-seek {
  margin-top: -6px;
}
@media (max-width: 900px) {
  .clip-title span {
    display: none;
  }
  .clip-title {
    gap: 4px;
    padding: 6px;
  }
  .chapter-select {
    max-width: 40vw;
  }
}
.clip-preview {
  position: relative;
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
}
.clip-preview img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.clip-loading,
.clip-error {
  gap: 12px;
  padding: 14px 18px;
  font: 14px var(--mono);
  position: relative;
  background: #161717d9;
  border-radius: 4px;
}
.clip-loading.pending {
  position: absolute;
  bottom: 10px;
  right: 14px;
  font-size: 12px;
  padding: 4px 8px;
  gap: 6px;
}
.clip-panel {
  background: var(--paper) url(/grain.svg);
  color: var(--pen);
  padding: 0 3vw 10px;
}
.filmstrip {
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: 4px;
  background: #161717;
  margin: 0 -3vw;
  padding: 12px 3vw 14px;
}
.filmstrip button,
.filmstrip div {
  position: relative;
  min-width: 0;
  height: clamp(44px, 9vh, 108px);
  background: #252625;
}
.filmstrip div {
  background: none;
}
.filmstrip button.active {
  outline: 2px solid #fc5348;
  outline-offset: 1px;
  z-index: 1;
}
.filmstrip button:hover:not(.active) {
  outline: 1px solid #eee;
}
.filmstrip img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.filmstrip span,
.filmstrip .q-icon {
  position: absolute;
  bottom: 2px;
  left: 2px;
  background: #121313b8;
  color: white;
  font: 11px var(--mono);
  padding: 1px 5px;
}
.filmstrip .q-icon {
  bottom: auto;
  left: auto;
  top: 3px;
  right: 3px;
  color: #fffbef;
  font: 16px 'Material Icons';
  padding: 0;
  border-radius: 50%;
}
.clip-seek {
  height: 36px;
  position: relative;
  margin: 3px 0;
}
.ruler {
  position: absolute;
  top: 16px;
  left: 8px;
  right: 8px;
  height: 4px;
  background: #ccc9c0;
  pointer-events: none;
}
.ruler i {
  display: block;
  background: var(--red);
  height: 100%;
}
.ruler span {
  position: absolute;
  top: -6px;
  background: #253846;
  width: 3px;
  height: 16px;
  transform: translateX(-50%);
}
.clip-seek input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  cursor: ew-resize;
  appearance: none;
  background: transparent;
}
.clip-seek input::-webkit-slider-thumb {
  appearance: none;
  background: var(--red);
  border-radius: 50%;
  border: 2px solid #fffef9;
  box-shadow: 0 0 0 1px var(--red);
  width: 16px;
  height: 16px;
}
.clip-seek output {
  position: absolute;
  bottom: 99%;
  transform: translateX(-50%);
  background: var(--pen);
  color: white;
  pointer-events: none;
  padding: 3px 8px;
  font: 12px var(--mono);
}
.clip-controls {
  justify-content: space-between;
  gap: 12px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
}
.position,
.stepping {
  font: 13px var(--mono);
  gap: 5px;
}
.clip-controls input {
  border: none;
  border-bottom: 1px dashed #b5b3ad;
  background: none;
  padding: 3px 0;
}
.clip-preview.playable {
  cursor: pointer;
}
.clip-play.q-btn {
  background: var(--pen);
  color: var(--paper);
  margin-right: 5px;
}
.clip-time {
  width: 15.5ch;
}
.frame-number {
  width: 7ch;
  text-align: right;
}
.clip-controls span {
  color: #69685f;
}
.grab {
  justify-self: end;
  background: var(--red);
  color: white;
  border-radius: 4px;
  white-space: nowrap;
}
.grab.disabled {
  background: #345343;
  opacity: 1 !important;
}
.scrub-help {
  font-size: 12px;
  text-align: center;
  margin-top: 8px;
  color: #5a5953;
}
@media (max-width: 970px) {
  .position span {
    display: none;
  }
  .clip-controls {
    gap: 5px;
  }
  .grab {
    font-size: 12px;
    padding: 5px 8px;
  }
  .position,
  .stepping {
    font-size: 12px;
  }
}
@media (max-height: 570px) {
  .scrub-help {
    display: none;
  }
  .filmstrip {
    padding-top: 6px;
    padding-bottom: 6px;
  }
  .clip-seek {
    margin: 0;
  }
}
</style>
