<script setup lang="ts">
import { helpTopic } from './help'
import { compose } from './spans'
import { useFootage } from './footage'
import { imageStyle } from './imageLook'
import { tr } from './i18n'
import { computed, watch, onMounted, onUnmounted, ref } from 'vue'
import LayerStack from './LayerStack.vue'
import { transitionTime } from './effects'
import Overlay from './Overlay.vue'
import { sceneImage, number, type Board } from './model'
import { useTransport } from './transport'
import { stamp } from './time'
import { cameraTransform, clamp } from './motion'
const props = defineProps<{ board: Board; index: number; draft?: boolean }>()
const emit = defineEmits(['close'])
const { timing, time, pause, play, total } = useTransport()
const starts = timing.value.shots.map((s) => s.start)
const lead = computed(() => time.value < starts[0])
const player = ref<HTMLElement>()
const index = computed(() =>
  Math.max(
    0,
    starts.findLastIndex((t) => t <= time.value),
  ),
)
const {
  available,
  enabled,
  filePicker,
  picked,
  framesByScene,
  switchMode,
  buffering,
  running,
  warning,
  seek,
  toggle,
} = useFootage(props.board, index)
watch(helpTopic, (topic) => {
  if (topic && buffering.value && running.value) toggle()
})
const frames = computed(() => compose(props.board.scenes).frames)
const scene = computed(() => frames.value[index.value])
const next = computed(() => frames.value[index.value + 1])
const elapsed = computed(() => time.value - starts[index.value])
const transition = computed(() => scene.value.transition)
const mix = computed(() => {
  const duration = scene.value.duration
  return clamp(1 - (duration - elapsed.value) / transitionTime(scene.value), 0, 1)
})
const fade = computed(() => ['Schwarzblende', 'Weißblende'].includes(transition.value))
const composite = computed(() => !!next.value && transition.value !== 'Schnitt' && mix.value > 0)
function filmStyle(index: number) {
  const u = mix.value
  const p = 100 * u
  const push =
    transition.value === 'Schieben rechts' ? 1 : transition.value === 'Schieben links' ? -1 : 0
  if (push && next.value) return { transform: 'translateX(' + push * (p - index * 100) + '%)' }
  if (!index) return {}
  if (fade.value) return { opacity: Number(u >= 0.5) }
  if (transition.value === 'Überblendung') return { opacity: u }
  if (transition.value === 'Wischblende rechts') return { clipPath: 'inset(0 ' + (100 - p) + '% 0 0)' }
  if (transition.value === 'Wischblende links') return { clipPath: 'inset(0 0 0 ' + (100 - p) + '%)' }
  if (transition.value === 'Diagonalblende')
    return { clipPath: 'polygon(0 0,' + 2 * p + '% 0,0 ' + 2 * p + '%)' }
  if (transition.value === 'Irisblende') return { clipPath: 'circle(' + 0.71 * p + '% at 50% 50%)' }
  return { opacity: 0 }
}
function skip(n: number) {
  seek(starts[clamp(lead.value ? 0 : index.value + n, 0, starts.length - 1)])
}
function controlPlayback(a: Record<string, unknown>) {
  if (a.kind === 'previous' || a.kind === 'next') skip(a.kind === 'previous' ? -1 : 1)
  else if (a.kind === 'seek' || a.kind === 'rewind')
    seek(a.kind === 'rewind' ? 0 : (a.position as number))
  else if (a.kind === 'pause') {
    if (running.value) toggle()
  } else if (a.kind === 'play') {
    if (a.position !== undefined) seek(a.position as number)
    if (a.until !== undefined && !enabled.value) void play(time.value, a.until as number)
    else if (!running.value) toggle()
  }
}
defineExpose({ controlPlayback, originals: switchMode })
function key(e: KeyboardEvent) {
  // Focus can still be on the time slider after seeking. Keep the player keys
  // from also triggering the slider or a previously focused button.
  if (['Space', 'ArrowRight', 'ArrowLeft', 'Escape'].includes(e.code)) {
    e.preventDefault()
    e.stopPropagation()
  }
  if (e.code === 'Space') {
    toggle()
  }
  if (e.code === 'ArrowRight') skip(1)
  if (e.code === 'ArrowLeft') skip(-1)
  if (e.code === 'Escape') emit('close')
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else player.value?.requestFullscreen?.()
}
onMounted(() => {
  void play(props.index < 0 ? time.value : props.index === 0 && !props.draft ? 0 : starts[props.index])
  window.addEventListener('keydown', key, true)
})
onUnmounted(() => {
  pause()
  window.removeEventListener('keydown', key, true)
})
</script>
<template>
  <section class="player" :data-help-screen="enabled ? 'originals' : 'preview'" ref="player">
    <div class="player-top">
      <b>{{ tr('preview') }}</b><span>{{
        lead ? tr('leadIn') : number(index) + ' · ' + (scene.title || tr('untitled'))
      }}</span>
      <template v-if="available">
        <input
          ref="filePicker"
          type="file"
          accept="video/*,.mkv,.mts,.m2ts,.vob,.mxf,.ts"
          multiple
          hidden
          @change="picked"
          @cancel="picked"
        />
        <span v-if="warning" class="missing" :title="warning"
          >{{ tr('stillFallback') }} · {{ warning }}</span
        >
        <q-btn
          class="originals"
          data-help="originals"
          dense
          flat
          no-caps
          :icon="buffering ? 'hourglass_empty' : 'movie'"
          :aria-pressed="enabled"
          :label="buffering ? tr('loading') : tr('originalVideos')"
          :title="tr('originalHelp')"
          @click="switchMode"
        />
      </template>
      <q-btn round flat icon="close" :aria-label="tr('close')" @click="emit('close')" />
    </div>
    <div class="screen" @click="toggle">
      <div v-if="lead" class="film" style="background: black" />
      <div
        v-else
        class="film"
        v-for="(s, i) in next && composite ? [scene, next] : [scene]"
        :key="s.id"
        :style="filmStyle(i)"
      >
        <div class="film-art" :style="{ transform: cameraTransform(s, i ? 0 : elapsed / s.duration) }">
          <img
            v-if="s.image"
            :src="framesByScene.get(s.id)?.[0] || sceneImage(s)"
            :style="imageStyle(s)"
            alt=""
          />
          <Overlay :marks="s.marks.filter((m) => m.type === 'pen')" />
        </div>
        <Overlay v-if="s.marks.some((m) => m.layer)" :marks="[]">
          <LayerStack
            :footage="framesByScene.get(s.id)"
            :scene="s"
            :scenes="board.scenes"
            :time="i ? 0 : elapsed / s.duration"
          />
        </Overlay>
      </div>
      <div
        v-if="fade"
        class="film"
        :style="{
          background: transition === 'Weißblende' ? 'white' : 'black',
          opacity: next ? 1 - Math.abs(2 * mix - 1) : mix,
        }"
      />
    </div>
    <div class="controls">
      <q-btn flat round icon="skip_previous" :aria-label="tr('previous')" @click="skip(-1)" />
      <q-btn
        flat
        round
        :icon="running ? 'pause' : 'play_arrow'"
        :aria-label="tr('playback')"
        @click="toggle"
      />
      <q-btn flat round icon="skip_next" :aria-label="tr('next')" @click="skip(1)" />
      <span>{{ stamp(Math.floor(time * 100) / 100) }}</span><q-slider
        :model-value="time"
        @update:model-value="(v) => seek(Number(v))"
        :min="0"
        :max="total"
        :step="0.01"
        dark
        dense
        color="red-5"
      />
      <span>{{ stamp(total) }}</span>
      <q-btn flat round icon="fullscreen" :aria-label="tr('fullscreen')" @click="fullscreen" />
    </div>
  </section>
</template>
<style scoped>
.player {
  position: fixed;
  inset: 0;
  background: #11141b;
  z-index: 5000;
  color: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.screen {
  position: relative;
  width: min(100vw, (100dvh - 136px) * 16 / 9);
  aspect-ratio: 16/9;
  overflow: hidden;
  cursor: pointer;
}
.film,
.film-art {
  position: absolute;
  inset: 0;
  background: white;
  transform-origin: top left;
}
.film-art img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.controls,
.player-top {
  width: min(100%, 1120px);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  font-variant-numeric: tabular-nums;
}
.player-top {
  justify-content: space-between;
}
.originals {
  flex: none;
  padding: 3px 9px;
  color: #dfdfdf;
}
.originals[aria-pressed='true'] {
  color: #ffe59c;
  background: #ffffff1a;
}
.missing {
  font-size: 12px;
  color: #ffe59c;
  max-width: 28vw;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.player-top > span:first-of-type {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.controls span {
  min-width: 72px;
  text-align: center;
}
.player:fullscreen .screen {
  width: min(100vw, 100dvh * 16 / 9);
}
.player:fullscreen .controls,
.player:fullscreen .player-top {
  position: absolute;
  z-index: 1;
  opacity: 0;
  background: #11141bd9;
  transition: opacity 0.2s;
}
.player:fullscreen .player-top {
  top: 0;
}
.player:fullscreen .controls {
  bottom: 0;
}
.player:fullscreen .controls:hover,
.player:fullscreen .player-top:hover {
  opacity: 1;
}
@media (max-width: 600px) {
  .controls {
    gap: 3px;
    padding: 6px;
  }
  .controls span {
    font-size: 12px;
    min-width: 56px;
  }
}
</style>
