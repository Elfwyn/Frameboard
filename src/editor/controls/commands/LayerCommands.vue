<script setup lang="ts">
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import ImageControls from '@/media/images/ImageControls.vue'
import LayerFields from '@/editor/layers/LayerFields.vue'
import { tr } from '@/app/i18n'
import { inject } from 'vue'
import { EditorContext } from '@/editor/useEditor'

const {
  selectedLevel,
  motifSize,
  patchRibbon,
  orderActions,
  order,
  layerLabel,
  patch,
  levels,
  selectLayer,
  activeLayer,
  draft,
  layerAction,
  contour,
  toggleContour,
  remove,
  props,
} = inject(EditorContext)!
</script>
<template>
  <template v-if="selectedLevel">
    <ImageControls
      inline
      :look="selectedLevel.layer"
      :size="motifSize"
      :disabled="selectedLevel.layer.locked"
      @patch="patchRibbon" />
    <hr />
    <Cmd
      v-for="a in orderActions"
      :key="a.label"
      :data-order="a.label"
      :label="tr(a.label)"
      :icon="a.icon"
      :disabled="!a.delta"
      @click="order(selectedLevel, a.delta)" />
    <hr />
    <Cmd icon="layers" :label="tr('layers')">
      <q-list class="ribbon-levels">
        <div class="cue-fields" v-if="!selectedLevel.layer.locked">
          <label
            >{{ tr('layerName')
            }}<input
              :value="layerLabel(selectedLevel)"
              maxlength="120"
              @keydown.enter="($event.target as HTMLInputElement).blur()"
              @change="
                patch(selectedLevel, {
                  name: ($event.target as HTMLInputElement).value.trim() || undefined,
                })
              "
          /></label>
        </div>

        <q-item
          v-for="(level, i) in levels"
          :key="i"
          :active="level === selectedLevel"
          clickable
          v-close-popup
          @click="selectLayer(level)"
        >
          <q-icon
            :name="
              !level
                ? 'image'
                : level.layer.hidden
                  ? 'visibility_off'
                  : level.layer.locked
                    ? 'lock'
                    : 'layers'
            "
          />
          {{ level ? layerLabel(level) : tr('backgroundLayer') }}
        </q-item>
      </q-list>
    </Cmd>
    <Cmd
      v-for="l in activeLayer ? [activeLayer] : []"
      :key="l.type"
      icon="settings"
      :label="tr('properties')"
      :disabled="l.layer.locked"
      ><LayerFields
        :mark="l"
        :scene="draft"
        :scenes="props.scenes"
        :gallery="props.gallery"
        @patch="patch(l, $event)"
        @order="order(l, $event)"
        @remove="layerAction(l, 'delete')"
        @travel="layerAction(l, 'travel')"
        @wand="layerAction(l, 'wand')"
        @upload="layerAction(l, 'upload')"
      />
    </Cmd>
    <template v-if="activeLayer?.type === 'mask' && !activeLayer.layer.locked">
      <Cmd
        v-if="activeLayer.layer.flip"
        icon="polyline"
        :label="tr(contour === activeLayer ? 'moveCutout' : 'editContour')"
        :active="contour === activeLayer"
        @click="toggleContour"
      />
      <Cmd icon="auto_fix_high" :label="tr('refineMask')" @click="layerAction(activeLayer, 'wand')" />
    </template>
    <Cmd
      :icon="selectedLevel.layer.hidden ? 'visibility' : 'visibility_off'"
      :label="tr(selectedLevel.layer.hidden ? 'showLayer' : 'hideLayer')"
      @click="patch(selectedLevel, { hidden: !selectedLevel.layer.hidden })" />
    <Cmd
      :icon="selectedLevel.layer.locked ? 'lock_open' : 'lock'"
      :label="tr(selectedLevel.layer.locked ? 'unlockLayer' : 'lockLayer')"
      @click="patch(selectedLevel, { locked: !selectedLevel.layer.locked })" />
    <Cmd
      v-if="activeLayer"
      icon="delete_outline"
      :label="tr('deleteSelection')"
      :disabled="activeLayer.layer.locked"
      @click="remove"
  /></template>
</template>
