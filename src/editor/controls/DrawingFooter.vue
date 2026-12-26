<script setup lang="ts">
import RibbonToggle from '@/ui/ribbon/RibbonToggle.vue'
import HistoryButtons from '@/ui/HistoryButtons.vue'
import { tr } from '@/app/i18n'
import { inject } from 'vue'
import { EditorContext } from '../useEditor'

const {
  magnify,
  beforeCrop,
  scale,
  hand,
  wand,
  paint,
  setPaint,
  wandTool,
  endWand,
  loading,
  editing,
  space,
  panning,
  travelTarget,
  armed,
  currentTool,
  layersOpen,
  activeLayer,
  contour,
  toggleContour,
  selectOnly,
  mark,
  sharedSelection,
  canUndo,
  canRedo,
  undo,
  endCrop,
  emit,
  save,
  props,
} = inject(EditorContext)!
</script>
<template>
  <div v-if="props.remote" class="touch-tools">
    <button :title="tr('zoomIn')" @click="magnify(-125)"><q-icon name="zoom_in" /></button>
    <button :title="tr('zoomOut')" @click="magnify(125)"><q-icon name="zoom_out" /></button>
    <button
      v-if="!beforeCrop"
      :title="tr('panView')"
      :disabled="scale === 1"
      :aria-pressed="hand && scale > 1"
      @click="hand = !hand"
    >
      <q-icon name="pan_tool" />
    </button>
    <template v-if="wand">
      <button
        v-for="mode in [1, 0] as const"
        :key="mode"
        :title="tr(mode ? 'lanPaint' : 'lanErase')"
        :aria-pressed="paint === mode"
        @click="setPaint(mode)"
      >
        <q-icon :name="mode ? 'brush' : 'remove_circle_outline'" />
      </button>
    </template>
  </div>
  <footer v-if="wand" class="wand-footer">
    <RibbonToggle />
    <span class="wand-readout"
      ><q-icon name="auto_fix_high" /> {{ tr('tolerance') }} {{ wandTool?.tolerance }}</span
    >
    <span class="wand-help">{{ tr('wandHelp') }}</span>
    <HistoryButtons
      :can-undo="!!wandTool?.canUndo"
      :can-redo="!!wandTool?.canRedo"
      @step="wandTool?.undo($event)"
    />
    <button class="invert-region" :title="tr('invertRegion') + ' · I'" @click="wandTool?.invert()">
      <q-icon name="invert_colors" />
    </button>
    <button :title="tr('cancel')" @click="endWand()"><q-icon name="close" /></button>
    <button class="apply-region" :disabled="!wandTool?.hasMask" @click="wandTool?.apply()">
      <q-icon name="done" />{{ tr('apply') }}
    </button>
  </footer>
  <footer v-else>
    <RibbonToggle />
    <span v-if="!beforeCrop" class="caption">{{ props.scene.title || tr('newScene') }}</span>
    <span v-if="scale > 1" class="scale">{{ Math.round(scale * 100) }} %</span>
    <div class="legend">
      <span v-if="beforeCrop" class="selection-tip">{{ tr('cropHelp') }}</span>
      <span v-else-if="loading">{{ tr('loadingImage') }}</span>
      <span v-else-if="editing">{{ tr('textHelp') }}</span>
      <span v-else-if="space || panning">{{ tr('panView') }}</span>
      <span v-else-if="travelTarget" class="selection-tip">{{ tr('drawTravel') }}</span>
      <span v-else-if="armed === 'mask'" class="selection-tip">{{ tr('traceMask') }}</span>
      <span v-else-if="currentTool" :style="{ color: currentTool.color }"
        >{{ currentTool.name }} · {{ tr('drag') }}</span
      >
      <span
        v-else-if="layersOpen && activeLayer?.type === 'mask' && activeLayer.layer.flip"
        class="selection-tip"
        >{{ tr(contour === activeLayer ? 'editContour' : 'moveMotif') }}</span
      >
      <button
        v-else-if="activeLayer?.type === 'mask' && activeLayer.layer.flip"
        class="selection-tip contour-switch"
        :aria-pressed="contour === activeLayer"
        @click="toggleContour"
      >
        <q-icon :name="contour === activeLayer ? 'open_with' : 'polyline'" />{{
          tr(contour === activeLayer ? 'moveCutout' : 'editContour')
        }}
      </button>
      <span v-else-if="activeLayer" class="selection-tip"
        >{{ tr(activeLayer.type) }} · {{ tr('layerHelp') }}</span
      >
      <span v-else-if="selectOnly" class="selection-tip">
        {{ mark || sharedSelection ? tr('selected') : tr('selectHelp') }} · {{ tr('exitSelect') }}
      </span>
      <template v-else-if="scale > 1">{{ tr('viewHelp') }}</template>
      <template v-else>
        <span class="red">{{ tr('panHelp') }}</span>
        <span class="green">{{ tr('zoomHelp') }}</span>
        <span class="blue">{{ tr('noteHelp') }}</span>
        <span>{{ tr('contextHelp') }}</span>
      </template>
    </div>
    <HistoryButtons
      v-if="!beforeCrop"
      :can-undo="canUndo && !loading"
      :can-redo="canRedo && !loading"
      @step="undo"
    />
    <button
      class="cancel-edit"
      :title="beforeCrop ? tr('cancel') : tr('discard')"
      @click="beforeCrop ? endCrop(true) : emit('close')"
    >
      {{ tr('cancel') }}
    </button>
    <button v-if="beforeCrop" class="accept-crop" @click="endCrop()">
      <q-icon name="crop" /> {{ tr('applyCrop') }}
    </button>
    <button class="done" :disabled="loading" :title="tr('done') + ' · Ctrl + S'" @click="save">
      <q-icon name="done" />{{ tr('done') }}
    </button>
  </footer>
</template>

<style scoped src="./footer.css"></style>

<style scoped>
.contour-switch {
  cursor: pointer;
  height: 100%;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  pointer-events: auto;
}
</style>
