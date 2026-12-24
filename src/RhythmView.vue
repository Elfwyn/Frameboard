<script setup lang="ts">
import Ribbon from './Ribbon.vue'
import Cmd from './RibbonButton.vue'
import { ribbonVisible } from './ribbon'
import RibbonToggle from './RibbonToggle.vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { tr } from './i18n'
import { number, type Board, sceneImage } from './model'
import { useTransport } from './transport'
import { stamp, seconds } from './time'
import { clamp } from './motion'
import { analyseBeats, suggestBeats } from './beats'
import { sortedMarkers, splitScenes, generateScenes, alignCuts, ticks } from './rhythm'
import Waveform from './Waveform.vue'
import { helpTopic } from './help'

const props = defineProps<{
  board: Board
  canUndo: boolean
  canRedo: boolean
  saving: boolean
  failed: boolean
}>()
const emit = defineEmits<{ close: []; undo: [redo: boolean]; update: [board: Board] }>()
const { time, playing, length, peaks, timing, play, pause, seek } = useTransport()
const $q = useQuasar()
const root = ref<HTMLElement>(),
  wave = ref<HTMLElement>()
const duration = computed(() => ticks(length.value) / 100)
const marks = computed(() => props.board.track?.markers ?? [])
const selected = ref<number>()
const pointer = ref<number>()
const zoom = ref(Math.max(1, Math.floor(duration.value / 22))),
  left = ref(0)
const maxZoom = computed(() => Math.max(1, duration.value / 0.5))
const span = computed(() => duration.value / zoom.value)
const right = computed(() => left.value + span.value)
const width = ref(1000)
const visible = (t: number) => t >= left.value - 1e-6 && t <= right.value + 1e-6
const pct = (t: number) => (100 * (t - left.value)) / span.value + '%'
const round = (t: number) => ticks(t) / 100
const fraction = (e: MouseEvent, el: HTMLElement) => {
  const box = el.getBoundingClientRect()
  return clamp((e.clientX - box.left) / box.width, 0, 1)
}
const at = (e: MouseEvent) => round(left.value + span.value * fraction(e, wave.value!))
const cursor = computed(() => pointer.value ?? selected.value ?? Math.min(duration.value, time.value))
function pan(t: number) {
  left.value = clamp(t, 0, Math.max(0, duration.value - span.value))
}
function changeZoom(factor: number, origin = cursor.value) {
  const focus = visible(origin) ? origin : left.value + span.value / 2
  const ratio = (focus - left.value) / span.value
  zoom.value = clamp(zoom.value * factor, 1, maxZoom.value)
  pan(focus - span.value * ratio)
}
function wheel(e: WheelEvent) {
  if (drag.value || panning.value) return
  const delta = e.deltaMode ? e.deltaY * 32 : e.deltaY
  if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(delta))
    pan(left.value + ((e.deltaX || delta) * span.value) / width.value)
  else
    changeZoom(
      Math.exp(clamp(-delta * 0.0035, -1, 1)),
      left.value + span.value * fraction(e, wave.value!),
    )
  pointer.value = at(e)
}
function jump(t: number) {
  pause()
  seek(clamp(t, 0, length.value))
  if (!visible(t)) pan(t - span.value / 2)
}
function toggle() {
  if (playing.value) pause()
  else {
    const start = time.value >= length.value - 0.005 ? 0 : time.value
    if (!visible(start)) pan(start - span.value / 4)
    void play(start, length.value)
  }
}
const sampling = ref(false)
function audition() {
  const target = cursor.value
  sampling.value = true
  void play(Math.max(0, target - 0.75), Math.min(length.value, target + 0.75), target)
}
watch(playing, (v) => {
  if (!v) sampling.value = false
})
watch(time, (t) => {
  if (playing.value && !sampling.value && !panning.value && !visible(t)) pan(t - span.value * 0.12)
})
const ruler = computed(() => {
  const min = (span.value * 96) / width.value
  const step =
    [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200, 1800].find(
      (n) => n >= min,
    ) ?? 3600
  const list: number[] = []
  for (let i = Math.ceil(left.value / step); i * step <= right.value; i++) list.push(round(i * step))
  return list
})
const strips = computed(() =>
  timing.value.shots
    .map((s, i) => ({ ...s, i }))
    .filter((s) => s.end > left.value && s.start < right.value),
)
const stripWidth = (s: { start: number; end: number }) =>
  (Math.min(right.value, s.end) - Math.max(left.value, s.start)) / span.value
let overviewGrab = 0
function navigate(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  const t = fraction(e, el) * duration.value
  if (e.type === 'pointerdown') {
    if (e.button === 2) {
      selected.value = undefined
      jump(round(t))
      return
    }
    if (e.button !== 0) return
    el.setPointerCapture(e.pointerId)
    overviewGrab = visible(t) ? t - left.value : span.value / 2
  }
  if (el.hasPointerCapture(e.pointerId)) pan(t - overviewGrab)
}

const panning = ref<{ id: number; x: number; origin: number }>()
const drag = ref<{ id: number; start: number; original: number; current: number }>()
const displayed = computed(() => marks.value.filter((t) => visible(t) && t !== drag.value?.original))
function nearest(times: number[], x: number, pixels: number) {
  const radius = (span.value * pixels) / width.value
  return times.reduce<number | undefined>(
    (best, t) => (Math.abs(t - x) < (best === undefined ? radius : Math.abs(best - x)) ? t : best),
    undefined,
  )
}
function press(e: PointerEvent) {
  if (drag.value || panning.value || (e.button !== 0 && e.button !== 2)) return
  const x = at(e)
  wave.value!.focus({ preventScroll: true })
  if (e.button === 2) {
    selected.value = undefined
    pointer.value = e.target === wave.value ? x : undefined
    jump(x)
    return
  }
  const original = e.target === wave.value ? nearest(displayed.value, x, 6) : undefined
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  if (original === undefined) {
    selected.value = undefined
    panning.value = { id: e.pointerId, x: e.clientX, origin: left.value }
    return
  }
  drag.value = { id: e.pointerId, start: x, original, current: original }
  pointer.value = original
  pause()
}
function move(e: PointerEvent) {
  const scroll = panning.value
  if (scroll) {
    if (scroll.id === e.pointerId) {
      pan(scroll.origin + ((scroll.x - e.clientX) * span.value) / width.value)
      pointer.value = at(e)
    }
    return
  }
  const d = drag.value
  if (!d && e.target !== wave.value) pointer.value = undefined
  else if (!d) {
    const x = at(e)
    pointer.value = nearest(displayed.value, x, 6) ?? nearest(candidates.value, x, 5) ?? x
  } else if (e.pointerId === d.id) {
    const next = round(d.original + at(e) - d.start)
    d.current = round(clamp(next, 0.01, duration.value - 0.01))
    pointer.value = d.current
  }
}
function commit(times: number[], focus?: number) {
  const markers = sortedMarkers(times, duration.value)
  if (focus !== undefined) {
    selected.value = focus
    jump(focus)
  } else selected.value = undefined
  if (markers.length === marks.value.length && markers.every((m, i) => marks.value[i] === m)) return
  emit('update', { ...props.board, track: { ...props.board.track!, markers } })
}
function cancelDrag() {
  panning.value = undefined
  drag.value = undefined
}
function finish(e: PointerEvent) {
  if (panning.value?.id === e.pointerId) {
    move(e)
    panning.value = undefined
    const box = wave.value!.getBoundingClientRect()
    if (e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right)
      pointer.value = undefined
    return
  }
  const d = drag.value
  if (!d || e.pointerId !== d.id) return
  move(e)
  drag.value = undefined
  const rest = marks.value.filter((t) => t !== d.original)
  if (rest.includes(d.current)) {
    selected.value = d.original
    return
  }
  commit([...rest, d.current], d.current)
}
function remove() {
  if (selected.value !== undefined) commit(marks.value.filter((m) => m !== selected.value))
}
function nudge(delta: number) {
  const old = selected.value
  pointer.value = undefined
  if (old === undefined) {
    jump(round(time.value + delta))
    return
  }
  const next = round(old + delta)
  if (next > 0 && next < duration.value && !marks.value.includes(next))
    commit(
      marks.value.map((t) => (t === old ? next : t)),
      next,
    )
}
function history(redo: boolean) {
  pause()
  drag.value = undefined
  selected.value = undefined
  emit('undo', redo)
}
const analysis = computed(() => analyseBeats(peaks.value!))
const suggest = ref(false)
const bpm = ref(0),
  stride = ref(4)
const anchor = ref<number>()
function showSuggestions() {
  if (!bpm.value) bpm.value = analysis.value.bpm
  suggest.value = !suggest.value
}
const proposals = computed(() =>
  suggest.value
    ? suggestBeats(analysis.value.attacks, bpm.value, stride.value, anchor.value).filter(
        (t) => t < duration.value,
      )
    : [],
)
const nearCuts = ref(false)
const candidates = computed(() => {
  const blocked = new Set(marks.value.flatMap((t) => [ticks(t) - 1, ticks(t), ticks(t) + 1]))
  const source = nearCuts.value ? alignCuts(props.board, proposals.value).matched : proposals.value
  return source.filter((t) => !blocked.has(ticks(t)))
})
function accept() {
  commit([...marks.value, ...candidates.value])
  suggest.value = false
}
const internal = computed(() =>
  marks.value.filter((t) => t > props.board.offset && t < timing.value.total),
)
const splitCount = computed(() => {
  const existing = new Set(timing.value.shots.map((s) => s.start))
  return internal.value.filter((t) => !existing.has(t)).length
})
const alignment = computed(() => alignCuts(props.board, marks.value))
function ask(title: string, message: string, action: () => void) {
  pause()
  $q.dialog({
    title,
    message,
    cancel: { label: tr('cancel'), flat: true, noCaps: true },
    ok: { label: title, unelevated: true, noCaps: true },
  }).onOk(action)
}
function apply(mode: 'splitAtMarks' | 'alignMarks' | 'makeScenes') {
  const count =
    mode === 'splitAtMarks'
      ? splitCount.value
      : mode === 'alignMarks'
        ? alignment.value.changed
        : marks.value.length + 1
  const hint =
    mode === 'splitAtMarks' ? 'splitExplain' : mode === 'alignMarks' ? 'alignExplain' : 'generateExplain'
  ask(tr(mode), tr(hint, { count: String(count) }), () => {
    const b = props.board
    const scenes =
      mode === 'makeScenes'
        ? generateScenes(marks.value, duration.value)
        : mode === 'alignMarks'
          ? alignment.value.scenes
          : splitScenes(b, marks.value)
    emit('update', { ...b, scenes, offset: mode === 'makeScenes' ? 0 : b.offset })
    $q.notify({ message: tr('rhythmDone', { count: String(scenes.length) }), timeout: 1800 })
  })
}
function addBeat() {
  const t = round(playing.value ? time.value : (pointer.value ?? time.value))
  if (t > 0 && t < duration.value) commit([...marks.value, t], playing.value ? undefined : t)
}
function key(e: KeyboardEvent) {
  if (helpTopic.value || e.isComposing || document.querySelector('.q-dialog,.q-menu')) return
  if (e.key === 'Escape') {
    if (drag.value || panning.value) cancelDrag()
    else emit('close')
  } else if (drag.value || panning.value || (e.target as HTMLElement)?.closest('input,select,textarea'))
    return
  else if (e.ctrlKey || e.metaKey) {
    if (e.code !== 'KeyZ' && e.code !== 'KeyY') return
    history(e.shiftKey || e.code === 'KeyY')
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    nudge((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.1 : 0.01))
  else if (e.code === 'Space') {
    if (!e.repeat) toggle()
  } else if (e.code === 'KeyR') {
    if (!e.repeat) audition()
  } else if (e.code === 'KeyM') {
    if (!e.repeat) addBeat()
  } else if (e.key === 'Delete' || e.key === 'Backspace') remove()
  else return
  e.preventDefault()
}
let observer: ResizeObserver
onMounted(() => {
  pause()
  pan(time.value - span.value / 3)
  root.value!.focus()
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.max(1, entry.contentRect.width)
  })
  observer.observe(wave.value!)
  window.addEventListener('keydown', key)
})
onUnmounted(() => {
  pause()
  observer.disconnect()
  window.removeEventListener('keydown', key)
})
</script>
<template>
  <div
    ref="root"
    class="rhythm"
    data-help-screen="rhythm"
    role="dialog"
    aria-modal="true"
    :aria-label="tr('rhythm')"
    tabindex="-1"
  >
    <Ribbon
      v-if="ribbonVisible"
      :tabs="['rhythm', 'beatMarks', 'scenes']"
      :context="board.track?.label"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :status="{
        label: tr(failed ? 'unsaved' : saving ? 'saving' : 'saved'),
        icon: failed ? 'o_error_outline' : saving ? 'sync' : 'done',
        warning: failed,
      }"
      switch-to="board"
      @step="history"
      @switch="emit('close')"
      v-slot="{ tab }"
    >
      <template v-if="tab === 'rhythm'">
        <Cmd
          :icon="playing ? 'pause' : 'play_arrow'"
          :label="tr(playing ? 'pauseMusic' : 'playMusic')"
          @click="toggle"
        />
        <Cmd icon="headphones" :label="tr('audition')" @click="audition" />
        <Cmd icon="zoom_out" :label="tr('zoomOut')" :disabled="zoom <= 1" @click="changeZoom(0.5)" />
        <Cmd icon="zoom_in" :label="tr('zoomIn')" :disabled="zoom >= maxZoom" @click="changeZoom(2)" />
        <Cmd icon="fit_screen" :label="tr('fitSong')" @click="changeZoom(1 / zoom)" />
      </template>
      <template v-if="tab !== 'scenes'">
        <Cmd icon="add_location_alt" :label="tr('addBeat')" @click="addBeat" />
        <Cmd icon="graphic_eq" :label="tr('proposals')" :active="suggest" @click="showSuggestions" />
      </template>
      <template v-if="tab === 'beatMarks'">
        <Cmd icon="chevron_left" :label="tr('earlier')" @click="nudge(-0.01)" />
        <Cmd icon="chevron_right" :label="tr('later')" @click="nudge(0.01)" />
        <Cmd
          icon="delete_outline"
          :label="tr('delete')"
          :disabled="selected === undefined"
          @click="remove"
        />
        <Cmd
          icon="delete_sweep"
          :label="tr('clearMarks')"
          :disabled="!marks.length"
          @click="ask(tr('clearMarks'), tr('clearExplain'), () => commit([]))"
        />
        <Cmd
          v-if="suggest"
          icon="done"
          :label="tr('acceptBeats', { count: String(candidates.length) })"
          :disabled="!candidates.length"
          @click="accept"
        />
      </template>
      <template v-if="tab === 'scenes'">
        <Cmd
          icon="add"
          :label="tr('makeScenes')"
          :disabled="!marks.length"
          @click="apply('makeScenes')"
        />
        <Cmd
          icon="align_horizontal_center"
          :label="tr('alignMarks')"
          :disabled="!alignment.changed"
          @click="apply('alignMarks')"
        />
        <Cmd
          icon="content_cut"
          :label="tr('splitAtMarks')"
          :disabled="!splitCount"
          @click="apply('splitAtMarks')"
        />
      </template>
    </Ribbon>
    <div v-else class="bar mast">
      <RibbonToggle />
      <q-btn flat dense no-caps icon="arrow_back" :label="tr('board')" @click="emit('close')" />
      <i />
      <strong>{{ tr('rhythm') }}</strong>
      <span class="filename">{{ board.track?.label }}</span>
      <q-space />
      <small :class="{ warn: failed }">{{ tr(failed ? 'unsaved' : saving ? 'saving' : 'saved') }}</small>
      <q-btn
        dense
        flat
        icon="undo"
        :disable="!canUndo"
        :title="tr('undo')"
        :aria-label="tr('undo')"
        @click="history(false)"
      />
      <q-btn
        dense
        flat
        icon="redo"
        :disable="!canRedo"
        :title="tr('redo')"
        :aria-label="tr('redo')"
        @click="history(true)"
      />
    </div>
    <div class="studio">
      <div class="bar transport">
        <q-btn
          class="play"
          unelevated
          round
          color="primary"
          :icon="playing ? 'pause' : 'play_arrow'"
          :aria-label="tr(playing ? 'pauseMusic' : 'playMusic')"
          @click="toggle"
        />
        <span class="clock"
          >{{ stamp(time) }} <small>/ {{ stamp(duration) }}</small></span
        >
        <q-btn flat dense no-caps icon="headphones" :label="tr('audition') + ' · R'" @click="audition" />
        <q-space />
        <q-btn
          flat
          dense
          icon="zoom_out"
          :aria-label="tr('zoomOut')"
          :disable="zoom <= 1"
          @click="changeZoom(0.5)"
        />
        <button class="zoom" :title="tr('fitSong')" @click="changeZoom(1 / zoom)">
          {{ Number(zoom.toFixed(1)) }}×
        </button>
        <q-btn
          dense
          flat
          icon="zoom_in"
          :aria-label="tr('zoomIn')"
          :disable="zoom >= maxZoom"
          @click="changeZoom(2)"
        />
        <q-btn
          dense
          flat
          icon="fit_screen"
          :aria-label="tr('fitSong')"
          :title="tr('fitSong')"
          @click="changeZoom(1 / zoom)"
        />
      </div>
      <div
        class="overview"
        @contextmenu.prevent
        :title="tr('overviewHint')"
        @pointerdown.prevent="navigate"
        @pointermove="navigate"
      >
        <Waveform :start="0" :span="duration" />
        <div class="window" :style="{ left: (100 * left) / duration + '%', width: 100 / zoom + '%' }" />
        <div class="needle" :style="{ left: (100 * time) / duration + '%' }" />
      </div>
      <div
        class="timeline"
        @wheel.prevent="wheel"
        :class="{ grabbing: drag || panning }"
        @contextmenu.prevent
        @pointerdown.prevent="press"
        @pointermove="move"
        @pointerup="finish"
        @pointercancel="cancelDrag"
        @lostpointercapture="cancelDrag"
        @pointerleave="!drag && !panning && (pointer = undefined)"
      >
        <div class="ruler" :title="tr('seekRuler')">
          <span v-for="t in ruler" :key="t" :style="{ left: pct(t) }">{{ stamp(t) }}</span>
        </div>
        <div
          ref="wave"
          class="wave"
          :class="{
            grab: pointer !== undefined && nearest(displayed, pointer, 6) !== undefined,
          }"
          tabindex="0"
          :aria-label="tr('waveHint')"
        >
          <div v-for="t in ruler" :key="t" class="gridline" :style="{ left: pct(t) }" />
          <Waveform :start="left" :span="span" />
          <div
            v-for="t in candidates.filter(visible)"
            :key="'p' + t"
            class="suggestion"
            :style="{ left: pct(t) }"
          />
          <div
            v-for="t in displayed"
            :key="t"
            class="marker"
            :class="{ selected: t === selected }"
            :data-time="t"
            :style="{ left: pct(t) }"
          />
          <div v-if="drag" class="marker selected" :style="{ left: pct(drag.current) }" />
          <div v-if="visible(time)" class="needle" :style="{ left: pct(time) }" />
          <div
            v-if="pointer !== undefined && visible(pointer)"
            class="cross"
            :style="{ left: pct(pointer) }"
          >
            <b :class="{ flip: pointer > left + 0.82 * span }">{{ stamp(pointer) }}</b>
          </div>
        </div>
        <div class="strips">
          <div
            v-for="s in strips"
            :key="s.id"
            class="strip"
            :class="{ current: time >= s.start && time < s.end }"
            :title="number(s.i) + ' · ' + board.scenes[s.i].title"
            :style="{ left: pct(Math.max(left, s.start)), width: stripWidth(s) * 100 + '%' }"
          >
            <img
              v-if="stripWidth(s) * width > 100 && board.scenes[s.i].image"
              :src="sceneImage(board.scenes[s.i])"
              alt=""
            />
            <span v-if="stripWidth(s) * width > 27"
              >{{ number(s.i) }} {{ stripWidth(s) * width > 75 ? board.scenes[s.i].title : '' }}</span
            >
          </div>
        </div>
      </div>
      <div class="bar hints">
        <span>{{ tr('waveHint') }}</span><q-space /><span>{{ tr('keyHint') }}</span>
      </div>
      <div class="controls">
        <div class="bar">
          <strong class="teal">{{ tr('beatMarks') }} · {{ marks.length }}</strong>
          <template v-if="selected !== undefined || drag">
            <q-btn dense flat icon="chevron_left" :aria-label="tr('earlier')" @click="nudge(-0.01)" />
            <span class="readout">{{ seconds(drag?.current ?? selected ?? 0) }} s</span>
            <q-btn dense flat icon="chevron_right" :aria-label="tr('later')" @click="nudge(0.01)" />
            <q-btn dense flat icon="delete_outline" :aria-label="tr('delete')" @click="remove" />
          </template>
          <q-space />
          <q-btn
            dense
            flat
            no-caps
            icon="delete_sweep"
            :disable="!marks.length"
            :label="tr('clearMarks')"
            @click="ask(tr('clearMarks'), tr('clearExplain'), () => commit([]))"
          />
          <q-btn
            dense
            no-caps
            data-help="beats"
            class="propose"
            :class="{ active: suggest }"
            icon="graphic_eq"
            :label="tr('proposals')"
            :icon-right="suggest ? 'expand_less' : 'expand_more'"
            unelevated
            @click="showSuggestions"
          />
        </div>
        <div data-help="beats" class="bar options" v-if="suggest">
          <span>{{ analysis.bpm ? tr('estimated', { bpm: String(analysis.bpm) }) : tr('noBeat') }}</span>
          <label><input v-model.number="bpm" type="number" step="0.1" min="30" max="300" /> BPM</label>
          <select
            v-model="stride"
            :aria-label="tr('beatSpacing')"
            @change="root?.focus({ preventScroll: true })"
          >
            <option v-for="n in [1, 2, 4, 8]" :value="n" :key="n">
              {{ n === 1 ? tr('eachBeat') : tr('nthBeat', { n: String(n) }) }}
            </option>
          </select>
          <q-btn
            flat
            dense
            no-caps
            :disable="anchor === undefined && selected === undefined"
            :label="anchor === undefined ? tr('anchorBeat') : tr('resetBeat')"
            @click="anchor = anchor === undefined ? selected : undefined"
          />
          <label
            ><input v-model="nearCuts" type="checkbox" @change="root?.focus({ preventScroll: true })" />
            {{ tr('nearCuts') }}</label
          >
          <q-space />
          <q-btn
            dense
            no-caps
            outline
            :label="tr('acceptBeats', { count: String(candidates.length) })"
            :disable="!candidates.length"
            @click="accept"
          />
        </div>
      </div>
      <div data-help="cuts" class="bar actions">
        <strong>{{ board.scenes.length }} {{ tr('scenes') }}</strong>
        <q-space />
        <q-btn
          outline
          no-caps
          class="generate"
          :disable="!marks.length"
          icon="add"
          :label="tr('makeScenes')"
          @click="apply('makeScenes')"
        />
        <q-btn
          outline
          no-caps
          class="align"
          :disable="!alignment.changed"
          icon="align_horizontal_center"
          :label="tr('alignMarks')"
          @click="apply('alignMarks')"
        />
        <q-btn
          unelevated
          no-caps
          class="split-at"
          :disable="!splitCount"
          icon="content_cut"
          :label="tr('splitAtMarks') + ' · ' + splitCount"
          @click="apply('splitAtMarks')"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.rhythm {
  position: fixed;
  inset: var(--ribbon-height) 0 0;
  z-index: 90;
  overflow: auto;
  background: #f6f5f0 url(/grain.svg);
  color: #212b39;
  outline: none;
  display: flex;
  flex-direction: column;
  --beat: #087668;
  --mono: 'IBM Plex Mono', monospace;
}
.bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.rhythm :deep(.q-btn) {
  padding: 6px 12px;
  min-height: 34px;
  font-size: 13px;
  border-radius: 6px;
}
.rhythm :deep(.q-btn--dense) {
  padding: 4px 8px;
}
.rhythm :deep(.q-icon) {
  font-size: 20px;
}
.mast {
  padding: 10px 24px;
  background: #fffefa;
  border-bottom: 1px solid #d5d4cf;
}
.mast strong {
  font-size: 17px;
}
.mast i {
  height: 20px;
  border-left: 1px solid #ccc;
}
.filename {
  color: #626b78;
  max-width: 35vw;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
small,
.hints {
  font-size: 12px;
  color: #626b78;
}
.warn {
  color: #bb2820;
}
.studio {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0 clamp(16px, 3vw, 54px) 18px;
  min-height: min-content;
}
.transport {
  padding: 15px 0;
}
.rhythm .play {
  border-radius: 50%;
  width: 40px;
  height: 40px;
}
.clock,
.readout,
.zoom {
  font: 500 15px var(--mono);
  font-variant-numeric: tabular-nums;
}
.zoom {
  font-size: 13px;
  min-width: 50px;
}
.overview,
.timeline {
  position: relative;
  overflow: hidden;
  user-select: none;
  touch-action: none;
  border: 1px solid #b5bdc4;
  background: #fffefa;
  border-radius: 7px;
}
.overview {
  height: 54px;
  flex-shrink: 0;
  color: #6b839f;
  cursor: grab;
  margin-bottom: 14px;
}
.overview:active {
  cursor: grabbing;
}
.window {
  position: absolute;
  inset-block: 0;
  box-shadow: 0 0 0 5000px #34486629;
  border: 2px solid #456a92;
  background: #6494cc0d;
  min-width: 2px;
}
.timeline {
  display: flex;
  flex-direction: column;
  min-height: 212px;
  flex: 1;
}
.ruler {
  height: 32px;
  position: relative;
  background: #f1f2ef;
  border-bottom: 1px solid #c4cbd0;
  color: #4b5c6e;
  cursor: grab;
}
.ruler span {
  position: absolute;
  top: 7px;
  padding-left: 6px;
  font: 12px var(--mono);
  height: 25px;
  border-left: 1px solid #aeb8c2;
}
.wave {
  position: relative;
  flex: 1;
  min-height: 130px;
  color: #335e8b;
  cursor: grab;
  outline: none;
  touch-action: none;
  overflow: hidden;
  background: linear-gradient(to bottom, transparent 49.8%, #b1bcc8 50%, transparent 50.2%);
}
.wave.grab {
  cursor: ew-resize;
}
.timeline.grabbing > *,
.timeline.grabbing .wave {
  cursor: grabbing;
}
.wave > * {
  pointer-events: none;
}
.gridline,
.needle,
.marker,
.cross,
.suggestion {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: 1px solid #dce1e4;
}
.needle {
  border-left: 2px solid #dc433b;
  pointer-events: none;
}
.wave .needle {
  top: 16px;
}
.cross {
  border-left: 1px dashed #192638;
}
.cross b {
  position: absolute;
  bottom: 8px;
  left: 5px;
  border-radius: 4px;
  background: #202d40;
  color: white;
  padding: 4px 7px;
  font: 12px var(--mono);
  white-space: nowrap;
}
.cross .flip {
  left: auto;
  right: 5px;
}
.marker {
  border-left: 2px solid var(--beat);
  box-shadow: 0 0 0 1px #fff9;
}
.marker:before {
  content: '';
  position: absolute;
  left: -7px;
  top: 0;
  width: 13px;
  height: 15px;
  clip-path: polygon(0 0, 100% 0, 100% 65%, 50% 100%, 0 65%);
  background: var(--beat);
}
.marker.selected {
  --beat: #c25402;
  border-color: var(--beat);
  z-index: 1;
}
.suggestion {
  border-left: 2px dashed #b37321;
  opacity: 0.85;
}
.strips {
  height: 44px;
  background: #e6e9eb;
  position: relative;
  border-top: 1px solid #c1c6cb;
  cursor: grab;
}
.strip {
  position: absolute;
  inset-block: 0;
  overflow: hidden;
  white-space: nowrap;
  display: flex;
  align-items: center;
  font-size: 12px;
  border-left: 1px solid #7e8d9c;
  background: #eef0f1;
}
.strip span {
  padding: 0 5px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.strip img {
  height: 100%;
  width: 62px;
  object-fit: cover;
}
.strip.current {
  background: #d4e5f6;
  box-shadow: inset 0 -3px #365b84;
}
.hints {
  padding: 10px 0 15px;
  gap: 4px 15px;
}
.controls {
  border-block: 1px solid #d5d7d4;
  padding: 12px 0;
}
.teal {
  color: var(--beat);
}
.propose,
.propose.active {
  color: var(--beat);
  background: #dcece6;
}
.options {
  margin-top: 12px;
  font-size: 13px;
}
.options input,
.options select {
  background: #fffefa;
  border: 1px solid #b7c1c4;
  border-radius: 5px;
  padding: 6px;
}
.options input[type='number'] {
  width: 82px;
}
.actions {
  padding-top: 16px;
}
.split-at {
  background: #26374d;
  color: white;
}
@media (max-width: 850px) {
  .bar {
    gap: 6px;
  }
  .mast {
    padding: 6px 12px;
  }
  .filename {
    display: none;
  }
  .studio {
    padding-inline: 10px;
  }
  .actions strong {
    display: none;
  }
  .actions .q-space {
    display: none;
  }
  .rhythm :deep(.q-btn) {
    font-size: 12px;
    padding: 4px 6px;
  }
}
</style>
