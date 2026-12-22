<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { credit } from './video'
import { tr } from './i18n'
import { layerTypes, type LayerType, type LayerMark, type Layer } from './effects'
import type { Strip } from './spans'
import { images, number, sceneImage, type Scene, type Concept } from './model'
import ImageControls from './ImageControls.vue'
import type { ImageLook } from './imageLook'
import LayerFields from './LayerFields.vue'
import { type QMenu } from 'quasar'

const props = defineProps<{
  layers: LayerMark[]
  strips: Strip[]
  active?: LayerMark
  scene: Scene
  scenes: Scene[]
  gallery: Concept[]
}>()
const emit = defineEmits<{
  create: [type: LayerType]
  select: [m: LayerMark]
  order: [m: LayerMark, delta: number]
  patch: [m: LayerMark, change: Partial<Layer>]
  action: [m: LayerMark, action: 'travel' | 'delete' | 'upload' | 'wand']
  adjust: [value: ImageLook]
  close: []
}>()
const strips = computed(
  () => new Map(props.strips.filter((bar) => bar.mark).map((bar) => [bar.mark!, bar])),
)
const inherited = (m: LayerMark) => !props.layers.includes(m)
const backdrop = (m: LayerMark) => !!m.layer.behind
const rows = computed(() => {
  // Use the original marks, not the frame's time-adjusted copies. Keep local
  // layers editable even if their cue begins in a later scene.
  const shared = [...strips.value.keys()].filter(inherited)
  const all = [...shared, ...props.layers]
  const front = all.filter((m) => !backdrop(m)).reverse()
  const back = all.filter(backdrop)
  // compose removes the redundant base strip when it supplies its own backdrop.
  const base =
    props.strips.some((b) => !b.mark) ||
    (!props.scene.image && props.scene.marks.some((m) => m.type === 'pen'))
  return [...front, ...(base ? [null] : []), ...back]
})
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
function select(m: LayerMark) {
  sharedSelection.value = inherited(m) ? m : undefined
  emit('select', m)
}

const list = ref<HTMLElement>()
const rename = ref<LayerMark>()
const target = ref(-1)
const moving = ref<LayerMark>()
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
    if (!moving.value) list.value?.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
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
function beginMove(e: PointerEvent, m: LayerMark) {
  if (e.button !== 0) return
  const grip = e.currentTarget as HTMLElement
  grip.setPointerCapture(e.pointerId)
  moving.value = m
  select(m)
}
function move(e: PointerEvent) {
  if (!moving.value) return
  const box = list.value!.getBoundingClientRect()
  if (e.clientY < box.top + 25) list.value!.scrollTop -= 14
  if (e.clientY > box.bottom - 25) list.value!.scrollTop += 14
  const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-level]')
  target.value = Number(row?.dataset.level ?? -1)
}
function cancelMove() {
  moving.value = undefined
  target.value = -1
}
function order(m: LayerMark, delta: number) {
  properties.value?.hide()
  emit('order', m, delta)
}
function drop() {
  const m = moving.value
  const destination = rows.value[target.value]
  if (m && destination && !inherited(destination) && backdrop(m) === backdrop(destination))
    emit('order', m, props.layers.indexOf(destination) - props.layers.indexOf(m))
  cancelMove()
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
    <div class="stack" ref="list">
      <template v-for="(m, i) in rows" :key="m ? id(m) : 'base'">
        <button
          v-if="!m"
          type="button"
          class="level scene-level"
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
        <div
          v-else
          :data-level="i"
          class="level"
          :class="{
            current: m === active || m === linked,
            inherited: inherited(m),
            muted: m.layer.hidden,
            destination: i === target,
            moving: m === moving,
          }"
          @click="select(m)"
          @contextmenu.prevent="show(m, $event)"
          @keydown.alt.up.stop.prevent="!inherited(m) && emit('order', m, 1)"
          @keydown.alt.down.stop.prevent="!inherited(m) && emit('order', m, -1)"
        >
          <q-icon
            v-if="inherited(m)"
            name="link"
            class="link-icon"
            :title="tr('sharedLayer', { range: span(m) })"
          />
          <button
            v-else
            class="grip"
            :title="tr('moveLayer')"
            :disabled="m.layer.locked"
            @pointerdown="beginMove($event, m)"
            @pointermove="move"
            @pointerup="drop"
            @lostpointercapture="cancelMove"
          >
            <q-icon name="drag_indicator" />
          </button>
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
        </div>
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
.scene-level {
  width: 100%;
  text-align: left;
}
.scene-level .base-icon {
  grid-column: span 2;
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
.stack {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.level {
  display: grid;
  grid-template-columns: 18px 24px 40px minmax(0, 1fr) 24px;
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
  outline: 2px solid #285886;
  outline-offset: -2px;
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
  cursor: grab;
  touch-action: none;
  color: #747472;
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
