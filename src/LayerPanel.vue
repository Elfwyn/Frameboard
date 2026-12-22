<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { credit } from './video'
import { tr } from './i18n'
import { layerTypes, type LayerType, type LayerMark, type Layer } from './effects'
import { panelRows, type Level } from './layerOrder'
import type { Strip } from './spans'
import { images, number, sceneImage, type Scene, type Concept } from './model'
import ImageControls from './ImageControls.vue'
import type { ImageLook } from './imageLook'
import LayerFields from './LayerFields.vue'
import { type QMenu } from 'quasar'

const props = defineProps<{
  layers: LayerMark[]
  strips: Strip[]
  contour: boolean
  active?: LayerMark
  scene: Scene
  scenes: Scene[]
  gallery: Concept[]
}>()
const emit = defineEmits<{
  contour: []
  extract: [image: string, type: 'wand' | 'mask']
  create: [type: LayerType]
  select: [m: Level]
  order: [m: Level, delta: number]
  patch: [m: LayerMark, change: Partial<Layer>]
  action: [m: LayerMark, action: 'travel' | 'delete' | 'upload' | 'wand']
  adjust: [value: ImageLook]
  close: []
}>()
const strips = computed(
  () => new Map(props.strips.filter((bar) => bar.mark).map((bar) => [bar.mark!, bar])),
)
const inherited = (m: LayerMark) => !props.layers.includes(m)
const rows = computed(() => panelRows(props.scene, props.layers, props.strips))
const inset = computed(() => rows.value.some((m) => m?.layer.behind && !m.layer.hidden))
function span(m: LayerMark) {
  const bar = strips.value.get(m)
  return bar && bar.last > bar.owner ? number(bar.owner) + '–' + number(bar.last) : ''
}
const sharedSelection = ref<LayerMark>()
const linked = computed(() =>
  sharedSelection.value && strips.value.has(sharedSelection.value) && !props.active
    ? sharedSelection.value
    : undefined,
)
function select(m: Level) {
  sharedSelection.value = m && inherited(m) ? m : undefined
  emit('select', m)
}

const current = computed(() => props.active ?? linked.value)
const selectedIndex = computed(() => (current.value ? rows.value.indexOf(current.value) : -1))
const sources = computed(() => {
  const names = new Map<string, string>()
  const m = current.value
  const image =
    m && (m.type === 'mask' && !m.layer.flip ? props.scene.image : m.layer.image || source(m)?.image)
  if (m && image) names.set(image, tr('selectedLayer') + ' · ' + label(m))
  if (props.scene.image && !names.has(props.scene.image))
    names.set(props.scene.image, tr('backgroundLayer') + ' · ' + props.scene.title)
  for (const item of [...props.gallery].reverse())
    if (!names.has(item.image)) names.set(item.image, item.title || tr('untitled'))
  return [...names].map(([image, title]) => ({ image, title }))
})
const list = ref<HTMLElement>()
const rename = ref<LayerMark>()
const target = ref(-1)
const moving = ref<Level>()
const dragIndex = computed(() => (moving.value === undefined ? -1 : rows.value.indexOf(moving.value)))
const properties = ref<QMenu>()
const ids = new WeakMap<LayerMark, number>()
let counter = 0
function id(m: LayerMark) {
  if (!ids.has(m)) ids.set(m, ++counter)
  return ids.get(m)!
}
function source(m: LayerMark) {
  return props.scenes.find((s) => s.id === m.layer.source)
}
function label(m: LayerMark) {
  return (
    m.layer.name ||
    props.gallery.find((g) => g.image === m.layer.image)?.title ||
    source(m)?.title ||
    tr(m.type)
  )
}
function video(m: LayerMark) {
  const image = m.layer.image || source(m)?.image
  return props.gallery.find((g) => g.image === image)?.video
}
function thumbnail(m: LayerMark) {
  if (m.type === 'mask' && !m.layer.flip) return sceneImage(props.scene)
  const s = source(m)
  return s ? sceneImage(s) : images[m.layer.image || '']
}
watch(
  () => props.active,
  async () => {
    await nextTick()
    if (moving.value === undefined)
      list.value?.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
  },
  { immediate: true },
)
function edit(m: LayerMark) {
  if (m.layer.locked) return
  rename.value = m
  nextTick(() => list.value?.querySelector('input')?.select())
}
function finish(m: LayerMark, input: HTMLInputElement) {
  if (rename.value !== m) return
  rename.value = undefined
  const name = input.value.trim() || undefined
  if (name !== label(m) && name !== m.layer.name) emit('patch', m, { name })
}
let startY = 0
function beginMove(e: PointerEvent, m: Level) {
  if (e.button !== 0 || m?.layer.locked || rows.value.length < 2) return
  const grip = e.currentTarget as HTMLElement
  grip.focus({ preventScroll: true })
  grip.setPointerCapture(e.pointerId)
  startY = e.clientY
  moving.value = m
  select(m)
}
function move(e: PointerEvent) {
  if (moving.value === undefined || !list.value) return
  if (Math.abs(e.clientY - startY) < 4) {
    target.value = -1
    return
  }
  const box = list.value.getBoundingClientRect()
  if (e.clientY < box.top + 25) list.value.scrollTop -= 14
  if (e.clientY > box.bottom - 25) list.value.scrollTop += 14
  // Use the row bounds even over gaps, disabled controls or captured pointers.
  const items = [...list.value.querySelectorAll<HTMLElement>('[data-level]')]
  const hit = items.findIndex((el) => e.clientY < el.getBoundingClientRect().bottom)
  const index = hit < 0 ? items.length - 1 : hit
  target.value =
    index === dragIndex.value ||
    e.clientX < box.left - 20 ||
    e.clientX > box.right + 20 ||
    e.clientY < box.top - 40 ||
    e.clientY > box.bottom + 40
      ? -1
      : index
}
function cancelByKey(e: KeyboardEvent) {
  if (moving.value === undefined) return
  e.stopPropagation()
  cancelMove()
}
function cancelMove() {
  moving.value = undefined
  target.value = -1
}
function order(m: Level, delta: number) {
  properties.value?.hide()
  emit('order', m, delta)
}
function drop(e: PointerEvent) {
  move(e)
  const m = moving.value
  const from = dragIndex.value
  const to = target.value
  cancelMove()
  if (m !== undefined && from >= 0 && to >= 0) order(m, from - to)
}
function show(m: LayerMark, e: MouseEvent) {
  if (m.layer.locked) return
  select(m)
  properties.value?.show(e)
}
function action(m: LayerMark, a: 'travel' | 'delete' | 'upload' | 'wand') {
  properties.value?.hide()
  emit('action', m, a)
}
</script>
<template>
  <section class="layer-panel" :aria-label="tr('layers')" @keydown.enter.stop @keydown.space.stop>
    <header>
      <q-icon name="layers" />{{ tr('layers') }} · {{ rows.length }}<q-space />
      <button :title="tr('montage')">
        <q-icon name="add" /><q-menu
          ><q-list>
            <q-item
              v-for="tool in layerTypes"
              :key="tool"
              clickable
              v-close-popup
              @click="emit('create', tool)"
              >{{ tr(tool) }}</q-item
            >
          </q-list></q-menu
        >
      </button>
      <button :aria-label="tr('close')" @click="emit('close')">
        <q-icon name="close" />
      </button>
    </header>
    <button v-if="sources.length" class="cutout-add" data-help="wand">
      <q-icon name="content_cut" />{{ tr('traceSource') }}<q-space /><q-icon name="expand_more" />
      <q-menu anchor="bottom right" self="top right" no-refocus>
        <div class="cutout-picker" data-help-panel="wand">
          <strong>{{ tr('newCutout') }}</strong>
          <div v-for="{ image, title } in sources" :key="image" class="cutout-choice">
            <img :src="images[image]" alt="" draggable="false" />
            <strong :title="title">{{ title }}</strong>
            <div>
              <button v-close-popup class="quick-wand" @click="emit('extract', image, 'wand')">
                <q-icon name="auto_fix_high" />{{ tr('wand') }}
              </button>
              <button v-close-popup class="quick-trace" @click="emit('extract', image, 'mask')">
                <q-icon name="gesture" />{{ tr('manualCutout') }}
              </button>
            </div>
          </div>
        </div>
      </q-menu>
    </button>
    <div class="stack" ref="list">
      <div
        v-for="(m, i) in rows"
        :key="m ? id(m) : 'base'"
        :data-level="i"
        class="level"
        :class="{
          'scene-level': !m,
          current: m && (m === active || m === linked),
          inherited: m && inherited(m),
          muted: m?.layer.hidden,
          destination: i === target,
          above: i === target && i < dragIndex,
          moving: m === moving,
        }"
        @click="select(m)"
        @contextmenu.prevent="m && show(m, $event)"
        @keydown.alt.up.stop.prevent="order(m, 1)"
        @keydown.alt.down.stop.prevent="order(m, -1)"
      >
        <button
          class="grip"
          :title="tr('moveLayer')"
          :aria-label="tr('moveLayer')"
          :disabled="m?.layer.locked || rows.length < 2"
          @pointerdown="beginMove($event, m)"
          @pointermove="move"
          @pointerup="drop"
          @pointercancel="cancelMove"
          @keydown.esc="cancelByKey"
          @lostpointercapture="cancelMove"
          @click.stop
        >
          <q-icon name="drag_indicator" />
        </button>
        <button
          v-if="!m"
          type="button"
          class="scene-settings"
          :title="tr('adjustImage')"
          :disabled="!scene.image"
        >
          <q-icon name="image" class="base-icon" />
          <span class="mini"
            ><img v-if="scene.image" :src="sceneImage(scene)" alt="" draggable="false" /><q-icon
              v-else
              name="draw"
          /></span>
          <span class="name"
            ><strong>{{ scene.title || tr('backgroundLayer') }}</strong>
            <small>{{ tr('backgroundLayer') }}{{ inset ? ' · ' + tr('pip') : '' }}</small>
          </span>
          <q-icon v-if="scene.image" name="tune" />
          <q-menu v-if="scene.image"
            ><ImageControls class="cue-fields" :look="scene.look" @patch="emit('adjust', $event)"
          /></q-menu>
        </button>
        <template v-else>
          <button
            class="eye"
            :title="tr(m.layer.hidden ? 'showLayer' : 'hideLayer')"
            @click="emit('patch', m, { hidden: !m.layer.hidden })"
          >
            <q-icon :name="m.layer.hidden ? 'visibility_off' : 'visibility'" />
          </button>
          <button class="mini" :title="tr('properties')" @click.stop="show(m, $event)">
            <img v-if="thumbnail(m)" :src="thumbnail(m)" alt="" draggable="false" /><q-icon
              v-else
              name="image"
            />
          </button>
          <div class="name">
            <input
              v-if="rename === m"
              :value="label(m)"
              maxlength="90"
              :aria-label="tr('renameLayer')"
              @blur="finish(m, $event.target as HTMLInputElement)"
              @keydown.stop
              @keydown.enter.prevent="!$event.isComposing && ($event.target as HTMLInputElement).blur()"
              @keydown.esc.prevent="rename = undefined"
            />
            <button
              v-else
              :title="label(m) + ' · ' + tr('renameLayer')"
              @dblclick="edit(m)"
              @keydown.f2.prevent="edit(m)"
            >
              {{ label(m) }}
            </button>
            <small :title="video(m) ? credit(video(m)!) : undefined"
              ><q-icon v-if="video(m)" name="movie" size="13px" />
              {{ m.layer.behind ? tr('layerBackground') : tr(m.type)
              }}<span v-if="span(m)" class="range"> · {{ span(m) }}</span></small
            >
          </div>
          <button
            class="lock"
            :title="tr(m.layer.locked ? 'unlockLayer' : 'lockLayer')"
            @click="emit('patch', m, { locked: !m.layer.locked })"
          >
            <q-icon :name="m.layer.locked ? 'lock' : 'lock_open'" />
          </button>
        </template>
      </div>
    </div>
    <div v-if="current" class="level-tools">
      <div class="tool-row">
        <button
          class="raise"
          :title="tr('forward')"
          :aria-label="tr('forward')"
          :disabled="current.layer.locked || selectedIndex <= 0"
          @click="order(current, 1)"
        >
          <q-icon name="arrow_upward" />
        </button>
        <button
          class="lower"
          :title="tr('backward')"
          :aria-label="tr('backward')"
          :disabled="current.layer.locked || selectedIndex >= rows.length - 1"
          @click="order(current, -1)"
        >
          <q-icon name="arrow_downward" />
        </button>
        <q-space />
        <button
          v-if="active?.type === 'mask' && thumbnail(active)"
          :disabled="active.layer.locked"
          class="refine"
          @click="action(active, 'wand')"
        >
          <q-icon name="auto_fix_high" />{{ tr('refineMask') }}
        </button>
      </div>
      <template v-if="active?.type === 'mask' && active.layer.flip && !active.layer.locked">
        <button class="toggle-contour" :aria-pressed="contour" @click="emit('contour')">
          <q-icon :name="contour ? 'open_with' : 'polyline'" />{{
            tr(contour ? 'moveCutout' : 'editContour')
          }}
        </button>
        <small v-if="!contour">{{ tr('dragCutout') }}</small>
      </template>
    </div>
    <q-menu ref="properties" no-parent-event touch-position no-refocus>
      <div v-if="linked && !linked.layer.locked" class="cue-fields shared-properties">
        <strong>{{ label(linked) }}</strong>
        <span class="shared-notice"
          ><q-icon name="link" /> {{ tr('sharedLayer', { range: span(linked) }) }}</span
        >
        <ImageControls :look="linked.layer" @patch="emit('patch', linked, $event)" />
      </div>
      <LayerFields
        v-else-if="active && !active.layer.locked"
        :mark="active"
        :scene="scene"
        :scenes="scenes"
        :gallery="gallery"
        @patch="emit('patch', active, $event)"
        @order="order(active, $event)"
        @wand="action(active, 'wand')"
        @remove="action(active, 'delete')"
        @travel="action(active, 'travel')"
        @upload="action(active, 'upload')"
      />
    </q-menu>
  </section>
</template>
<style scoped>
.layer-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 34px;
  width: var(--layers-width);
  display: flex;
  flex-direction: column;
  background: var(--paper) url(/grain.svg);
  border: 1px solid var(--rule);
  box-shadow: -3px 4px 13px #32291220;
  font-size: 13px;
  user-select: none;
}
header {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 9px;
  border-bottom: 1px solid var(--rule);
  font-weight: 600;
}
.scene-settings {
  grid-column: 2 / -1;
  display: grid;
  grid-template-columns: 24px 40px minmax(0, 1fr) 24px;
  align-items: center;
  gap: 3px;
  width: 100%;
  text-align: left;
}
.scene-level .base-icon {
  justify-self: center;
  color: #676862;
}
.name strong {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link-icon,
.range,
.shared-notice {
  color: #17665e;
}
.shared-notice {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 1.4;
  background: #e3f0e9;
  padding: 7px;
  border-radius: 4px;
}
.cutout-add,
.tool-row,
.cutout-choice button,
.level-tools button {
  display: flex;
  align-items: center;
  gap: 5px;
}
.cutout-add,
.level-tools {
  background: #ebf4ef;
  color: #145d57;
  padding: 7px 9px;
  border-block: 1px solid #17665e30;
}
.level-tools {
  display: grid;
  gap: 4px;
}
.level-tools button,
.cutout-choice button {
  padding: 5px 6px;
  border-radius: 4px;
}
.level-tools button:enabled:hover,
.cutout-add:hover,
.cutout-choice button:hover {
  background: #17665e19;
}
.level-tools small {
  line-height: 1.35;
}
.cutout-picker {
  width: min(360px, 92vw);
  max-height: 56vh;
  overflow: auto;
  font-size: 13px;
  padding: 8px;
  background: var(--paper);
}
.cutout-picker > strong {
  display: block;
  padding: 6px;
  position: sticky;
  top: -8px;
  background: var(--paper);
  z-index: 1;
}
.cutout-choice {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr);
  gap: 3px 8px;
  padding: 7px 2px;
  border-top: 1px solid #47474130;
}
.cutout-choice img {
  width: 58px;
  height: 53px;
  object-fit: contain;
  grid-row: span 2;
  background: #fff;
}
.cutout-choice strong {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cutout-choice div {
  display: flex;
  flex-wrap: wrap;
  color: #145d57;
}
.stack {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.level {
  display: grid;
  grid-template-columns: 23px 24px 40px minmax(0, 1fr) 24px;
  align-items: center;
  gap: 3px;
  padding: 4px 3px;
  border-bottom: 1px solid #47474130;
  min-height: 47px;
}
.level:hover {
  background: #fffae2;
}
.level.current {
  background: #fff0ac;
  box-shadow: inset 3px 0 #b3483d;
}
.level.destination {
  background: #d7eff0;
  box-shadow: inset 0 -3px #17665e;
}
.level.destination.above {
  box-shadow: inset 0 3px #17665e;
}
.level.moving {
  opacity: 0.6;
}
.level.muted .name,
.level.muted .mini {
  opacity: 0.52;
}
button {
  color: inherit;
  cursor: pointer;
  font: inherit;
}
.q-icon {
  font-size: 17px;
}
.grip {
  align-self: stretch;
  cursor: grab;
  touch-action: none;
  color: #747472;
}
.grip:active {
  cursor: grabbing;
}
.grip:hover:enabled {
  background: #17665e19;
  color: #17665e;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.mini {
  height: 36px;
  background: #ffffffa8;
  border: 1px solid #aca99e;
}
.mini img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.name {
  padding-left: 4px;
}
.name button,
.name input,
.name small {
  display: block;
  width: 100%;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}
.name button {
  font-weight: 600;
}
.name input {
  background: #fff;
  border: 1px solid #97702f;
  font: inherit;
}
.name small {
  color: #686662;
  margin-top: 1px;
}
</style>
