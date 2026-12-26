<script setup lang="ts">
import Waveform from './Waveform.vue'
import RhythmHeader from './RhythmHeader.vue'
import BeatControls from './beats/BeatControls.vue'
import { type Props, type Events } from './bindings'
import { tr } from '@/app/i18n'
import { number } from '@/project/model'
import { sceneImage } from '@/project/storage/images'
import { stamp } from '@/project/timeline/time'
import { useRhythmView, RhythmViewContext } from './useRhythmView'
import { provide } from 'vue'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useRhythmView({ props, emit })
provide(RhythmViewContext, view)
const {
  playing,
  toggle,
  time,
  duration,
  audition,
  zoom,
  changeZoom,
  maxZoom,
  navigate,
  left,
  drag,
  panning,
  wheel,
  press,
  move,
  finish,
  cancelDrag,
  pointer,
  ruler,
  pct,
  nearest,
  displayed,
  span,
  candidates,
  visible,
  selected,
  strips,
  stripWidth,
  width,
  root,
  wave,
} = view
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
    <RhythmHeader />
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
      <BeatControls />
    </div>
  </div>
</template>
<style scoped src="./studio.css"></style>
<style scoped src="./timeline.css"></style>
<style scoped src="./beats/controls.css"></style>
