<script setup lang="ts">
import ClipTitle from './ClipTitle.vue'
import { type Props, type Events } from './bindings'
import { tr } from '@/app/i18n'
import { timecode } from '../decode'
import { clamp } from '@/project/timeline/motion'
import { useVideoScrubber, VideoScrubberContext } from './useVideoScrubber'
import { provide } from 'vue'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useVideoScrubber({ props, emit })
provide(VideoScrubberContext, view)
const {
  saving,
  wheel,
  last,
  togglePlayback,
  cache,
  current,
  lastPreview,
  failed,
  buffering,
  us,
  strip,
  times,
  move,
  captured,
  chapters,
  chapterName,
  activeChapter,
  end,
  jumpChapter,
  trackHover,
  hover,
  startDrag,
  scrub,
  finish,
  playing,
  pause,
  jump,
  step,
  saved,
  grab,
  api,
  shareVideo,
} = view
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
      <ClipTitle />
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
<style scoped src="./preview.css"></style>
<style scoped src="./scrubber.css"></style>
