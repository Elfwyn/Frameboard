<script setup lang="ts">
import CutoutPicker from './CutoutPicker.vue'
import ImageControls from '@/media/images/ImageControls.vue'
import LayerFields from './LayerFields.vue'
import { type Props, type Events } from './bindings'
import { credit } from '@/media/video/decode'
import { tr } from '@/app/i18n'
import { layerTypes } from '@/project/layers/effects'
import { sceneImage } from '@/project/storage/images'
import { useLayerPanel } from './useLayerPanel'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useLayerPanel({ props, emit })
const {
  rows,
  sources,
  id,
  linked,
  inherited,
  target,
  dragIndex,
  moving,
  show,
  order,
  beginMove,
  move,
  drop,
  cancelMove,
  cancelByKey,
  inset,
  thumbnail,
  rename,
  label,
  finish,
  edit,
  video,
  span,
  current,
  selectedIndex,
  action,
  list,
  properties,
} = view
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
    <CutoutPicker :sources="sources" @extract="(image, type) => emit('extract', image, type)" />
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
        @click="emit('select', m)"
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
    <q-menu ref="properties" no-parent-event touch-position self="center start" no-refocus>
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
<style scoped src="./panel.css"></style>
