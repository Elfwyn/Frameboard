<script setup lang="ts">
import { type Props, type Events } from './bindings'
import { tr } from '@/app/i18n'
import { useWandSelection } from './useWandSelection'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useWandSelection({ props, emit })
const {
  brush,
  w,
  h,
  start,
  move,
  cursor,
  stop,
  painting,
  radius,
  canvas,
  invert,
  apply,
  undo,
  canUndo,
  canRedo,
  hasMask,
  tolerance,
} = view
defineExpose({ invert, apply, undo, canUndo, canRedo, hasMask, tolerance })
</script>
<template>
  <div class="wand-stage" @dblclick.stop @contextmenu.stop.prevent @wheel="brush">
    <canvas
      :width="w"
      :height="h"
      ref="canvas"
      :aria-label="tr('wand')"
      @pointerdown="start"
      @pointermove="move"
      @pointerleave="cursor = undefined"
      @pointerup="stop"
      @pointercancel="stop"
      @lostpointercapture="stop"
    />
    <svg v-if="cursor && painting" viewBox="0 0 960 540">
      <circle
        :cx="cursor[0]"
        :cy="cursor[1]"
        :r="radius"
        fill="none"
        stroke="#101720"
        stroke-width="2"
      />
      <circle :cx="cursor[0]" :cy="cursor[1]" :r="radius" fill="none" stroke="white" />
    </svg>
  </div>
</template>
<style scoped src="./wand.css"></style>
