<script setup lang="ts">
import LayerStack from '@/ui/scene/LayerStack.vue'
import Overlay from '@/ui/scene/Overlay.vue'
import { helpTopic } from '@/handbook/help'
import { compose } from '@/project/timeline/spans'
import { useFootage } from './footage'
import { imageStyle } from '@/media/images/imageLook'
import { tr } from '@/app/i18n'
import { computed, watch, onMounted, onUnmounted, ref } from 'vue'
import { sceneImage } from '@/project/storage/images'
import { number, type Board } from '@/project/model'
import { useTransport } from './transport'
import { stamp } from '@/project/timeline/time'
import { cameraTransform, clamp, transitionTime } from '@/project/timeline/motion'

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
/**
 * Compute camera and transition styling for a preview row.
 * @param index - Scene index.
 * @returns The frame styles.
 */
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
/**
 * Move playback by the requested number of scenes.
 * @param n - Signed scene count.
 * @returns Nothing.
 */
function skip(n: number) {
  seek(starts[clamp(lead.value ? 0 : index.value + n, 0, starts.length - 1)])
}
/**
 * Route an API action to the preview player.
 * @param a - Operation arguments.
 * @returns Nothing.
 */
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
/**
 * Handle preview keyboard shortcuts.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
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
/**
 * Toggle fullscreen preview.
 * @returns Nothing.
 */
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
<style scoped src="./Player.css"></style>
