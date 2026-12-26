<script setup lang="ts">
import Wand from './masks/Wand.vue'
import LayerStack from '@/ui/scene/LayerStack.vue'
import Overlay from '@/ui/scene/Overlay.vue'
import DrawingRibbon from './controls/DrawingRibbon.vue'
import CanvasMenu from './controls/CanvasMenu.vue'
import DrawingSidebar from './controls/DrawingSidebar.vue'
import DrawingFooter from './controls/DrawingFooter.vue'
import { type Props, type Events } from './bindings'
import { tr } from '@/app/i18n'
import { type Scene } from '@/project/model'
import { sceneImage } from '@/project/storage/images'
import { helpTopic } from '@/handbook/help'
import { imageStyle } from '@/media/images/imageLook'
import { cropStyle } from '@/media/images/crop'
import { useEditor, EditorContext } from './useEditor'
import { provide } from 'vue'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const draft = defineModel<Scene>('draft', { required: true })
const view = useEditor({ props, emit, draft })
provide(EditorContext, view)
const {
  gesture,
  layersOpen,
  beforeCrop,
  wand,
  helpScreen,
  load,
  fileTarget,
  turning,
  panning,
  space,
  hand,
  scale,
  currentTool,
  travelTarget,
  selectOnly,
  wheel,
  start,
  move,
  finish,
  cancelDrag,
  doubleClick,
  transform,
  paint,
  endWand,
  wandError,
  traceImage,
  tracing,
  mark,
  canvasMarks,
  sharedSelection,
  selected,
  pinned,
  activeLayer,
  contour,
  composition,
  index,
  editScenes,
  pick,
  windows,
  editing,
  textStyle,
  endText,
  panel,
  upload,
  layerUpload,
  viewport,
  wandTool,
  background,
  input,
  busy,
  pendingImage,
  menuOpen,
  runPreview,
  snapshot,
  accept,
  step,
  save,
  canUndo,
  canRedo,
} = view
defineExpose({
  /**
   * Check whether automation can safely edit the drawing.
   * @returns Whether any tool, menu or gesture is active.
   */
  apiBusy: () => !!(busy() || pendingImage.value || menuOpen.value),
  runPreview,
  snapshot,
  busy,
  accept,
  step,
  save,
  canUndo,
  canRedo,
})
</script>
<template>
  <DrawingRibbon />
  <section
    class="editor"
    :data-help-screen="helpScreen"
    :class="{ 'layers-open': layersOpen && !beforeCrop && !wand }"
    ref="panel"
    :inert="previewing"
  >
    <input
      ref="upload"
      hidden
      type="file"
      accept="image/png,image/webp,image/jpeg"
      @change="load(($event.target as HTMLInputElement).files?.[0])"
    />
    <input
      ref="layerUpload"
      hidden
      type="file"
      accept="image/png,image/webp,image/jpeg"
      @change="load(($event.target as HTMLInputElement).files?.[0], fileTarget)"
    />
    <div
      class="drawing"
      ref="viewport"
      tabindex="-1"
      :class="{
        turning: !!turning,
        moving: panning,
        grab: space || (hand && scale > 1) || !!beforeCrop,
        cropping: !!beforeCrop,
        creating: currentTool || travelTarget,
        selecting: selectOnly,
      }"
      @wheel.prevent="wheel"
      @pointerdown.prevent="start"
      @pointermove="move"
      @pointerup="finish"
      @pointercancel="gesture.pointer === $event.pointerId && cancelDrag()"
      @lostpointercapture="finish"
      @dblclick="doubleClick"
      @dragover.prevent
      @drop.prevent="load($event.dataTransfer?.files[0])"
    >
      <div class="artwork" :style="{ transform }">
        <Wand
          v-if="wand"
          ref="wandTool"
          :src="wand.src"
          :crop="wand.crop"
          :existing="wand.existing"
          :space="space || (hand && scale > 1)"
          :paint="paint"
          @apply="endWand"
          @error="wandError"
        />
        <template v-else-if="traceImage">
          <img class="trace-source" :src="traceImage" draggable="false" alt="" />
          <Overlay v-if="tracing && mark" :marks="[mark]" />
        </template>
        <template v-else>
          <img
            ref="background"
            v-if="draft.image"
            :src="sceneImage(draft)"
            :style="beforeCrop ? cropStyle(draft.crop) : imageStyle(draft)"
            draggable="false"
            alt=""
          />
          <Overlay
            v-if="!beforeCrop"
            :marks="canvasMarks"
            :selected="tracing ? -1 : sharedSelection ? canvasMarks.indexOf(sharedSelection) : selected"
            :selecting="selectOnly"
            :pinned="!!pinned && pinned === (activeLayer ?? sharedSelection)"
            :contour="!!activeLayer && contour === activeLayer"
          >
            <LayerStack
              v-if="!tracing"
              :scene="composition.frames[index]"
              :scenes="editScenes"
              :pick="pick"
            />
            <g v-for="(win, i) in windows" :key="i" :transform="win.transform">
              <rect
                class="shared-window"
                :data-window="i"
                :x="win.x"
                :y="win.y"
                :width="win.w"
                :height="win.h"
                fill="transparent"
                stroke="#17665e"
                stroke-width="3"
                stroke-dasharray="10 5"
              >
                <title>{{ tr('sharedLayer', { range: win.range }) }}</title>
              </rect>
              <g pointer-events="none" :transform="'translate(' + win.x + ' ' + win.y + ')'">
                <rect width="105" height="31" rx="4" fill="#17665e" />
                <text x="8" y="22" font-size="20" fill="white">✥ {{ win.range }}</text>
              </g>
            </g>
          </Overlay>
        </template>
      </div>
      <output v-if="turning" class="turn-angle">{{ turning.degrees.toLocaleString() }}°</output>
      <input
        v-if="editing && mark?.type === 'text'"
        ref="input"
        id="markText"
        v-model="mark.text"
        :aria-label="tr('effectNote')"
        :style="textStyle"
        @pointerdown.stop
        @dblclick.stop
        @contextmenu.stop
        @blur="!helpTopic && endText()"
        @keydown.enter.stop="!$event.isComposing && endText()"
        @keydown.esc.stop.prevent="endText(true)"
      />
      <CanvasMenu />
    </div>
    <DrawingSidebar />
    <DrawingFooter />
  </section>
</template>
<style scoped src="./canvas/canvas.css"></style>
