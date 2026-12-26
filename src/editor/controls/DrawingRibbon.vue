<script setup lang="ts">
import Ribbon from '@/ui/ribbon/Ribbon.vue'
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import CueFields from '../layers/CueFields.vue'
import LayerCommands from './commands/LayerCommands.vue'
import PictureCommands from './commands/PictureCommands.vue'
import { thumbnailUrl } from '@/project/storage/images'
import { number } from '@/project/model'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { tr } from '@/app/i18n'
import TransitionCommands from './commands/TransitionCommands.vue'
import { helpTopic } from '@/handbook/help'
import { inject } from 'vue'
import { EditorContext } from '../useEditor'

const {
  ribbonTabs,
  selectedLevel,
  index,
  draft,
  layerLabel,
  wand,
  wandTool,
  beforeCrop,
  canUndo,
  loading,
  canRedo,
  undo,
  runPreview,
  endWand,
  endCrop,
  selectOnly,
  toggleSelection,
  layersOpen,
  toggleLayers,
  scale,
  reset,
  mark,
  editText,
  remove,
  helpScreen,
  emit,
  tools,
  icons,
  armed,
  choose,
  ribbonText,
  palette,
  penColor,
  recolor,
  stroke,
  resize,
  patchCamera,
  startWand,
  montageTools,
  latest,
  extract,
  insertSource,
  save,
} = inject(EditorContext)!
</script>
<template>
  <Ribbon
    v-if="ribbonVisible"
    :tabs="ribbonTabs"
    :selection="selectedLevel"
    :context="
      [number(index), draft.title, selectedLevel && layerLabel(selectedLevel)]
        .filter(Boolean)
        .join(' · ')
    "
    :can-undo="wand ? !!wandTool?.canUndo : !beforeCrop && canUndo && !loading"
    :can-redo="wand ? !!wandTool?.canRedo : !beforeCrop && canRedo && !loading"
    :preview-label="wand || beforeCrop ? undefined : 'draftPreview'"
    :preview-disabled="loading"
    @step="wand ? wandTool?.undo($event) : undo($event)"
    @preview="runPreview"
    v-slot="{ tab }"
  >
    <template v-if="wand">
      <Cmd icon="invert_colors" :label="tr('invertRegion')" @click="wandTool?.invert()" />
      <Cmd icon="check" :label="tr('apply')" :disabled="!wandTool?.hasMask" @click="wandTool?.apply()" />
      <Cmd icon="close" :label="tr('cancel')" @click="endWand()" />
    </template>
    <template v-else-if="beforeCrop">
      <Cmd icon="crop" :label="tr('applyCrop')" @click="endCrop()" />
      <Cmd icon="close" :label="tr('cancel')" @click="endCrop(true)" />
    </template>
    <template v-else>
      <template v-if="tab === 'selectedLayer' && selectedLevel">
        <LayerCommands />
      </template>
      <template v-else-if="tab === 'edit'">
        <Cmd
          icon="near_me"
          :label="tr(selectOnly ? 'endSelect' : 'select')"
          :active="selectOnly"
          @click="toggleSelection"
        />
        <Cmd icon="layers" :label="tr('layers')" :active="layersOpen" @click="toggleLayers" />
        <Cmd icon="fit_screen" :label="tr('resetView')" :disabled="scale === 1" @click="reset" />
        <Cmd icon="o_gradient" :label="tr('transition')">
          <TransitionCommands />
        </Cmd>
        <Cmd
          v-if="mark?.type === 'text'"
          icon="title"
          :label="tr('editText')"
          @click="editText(false)"
        />
        <Cmd
          icon="delete_outline"
          :label="tr('deleteSelection')"
          :disabled="!mark || mark.layer?.locked"
          @click="remove"
        />
        <Cmd icon="o_menu_book" :label="tr('handbook')" @click="helpTopic = helpScreen" />
        <Cmd icon="close" :label="tr('discard')" @click="emit('close')" />
      </template>
      <template v-else-if="tab === 'drawDirection'">
        <Cmd
          v-for="t in tools.filter((t) => t.shortcut)"
          :key="t.type"
          :icon="icons[t.type]"
          :label="t.name"
          :active="armed === t.type"
          @click="choose(armed === t.type ? undefined : t.type)"
        />
        <Cmd icon="title" :label="tr('addText')" @click="ribbonText" />
        <Cmd v-if="!selectedLevel" icon="palette" :label="tr(mark ? 'lineStyle' : 'penStyle')"
          ><div class="q-pa-md">
            <div class="row q-gutter-sm">
              <button
                v-for="c in palette"
                :key="c"
                class="swatch"
                :title="c"
                :class="{ chosen: c === (mark?.color || penColor) }"
                :style="{ background: c }"
                @click="recolor(c)"
              />
            </div>
            <q-slider
              class="q-mt-sm"
              :model-value="mark?.width || stroke"
              :min="2"
              :max="16"
              :step="1"
              @change="resize"
            />
          </div>
        </Cmd>
        <Cmd
          v-if="draft.marks.some((m) => ['arrow', 'start', 'zoom'].includes(m.type))"
          icon="o_videocam"
          :label="tr('cameraTiming')"
          ><div class="cue-fields" data-help-panel="cue">
            <CueFields
              :cue="draft.cameraCue || {}"
              :duration="draft.duration"
              :pan="draft.marks.some((m) => m.type === 'arrow')"
              @patch="patchCamera"
            /></div
        ></Cmd>
      </template>
      <template v-else-if="tab === 'picture'">
        <PictureCommands />
      </template>
      <template v-else>
        <Cmd icon="layers" :label="tr('layers')" :active="layersOpen" @click="toggleLayers" />
        <Cmd icon="auto_fix_high" :label="tr('wand')" :disabled="!draft.image" @click="startWand()" />
        <Cmd
          v-for="t in montageTools"
          :key="t.type"
          :icon="icons[t.type]"
          :label="t.name"
          :active="armed === t.type"
          @click="choose(t.type)"
        />
        <Cmd icon="content_cut" :label="tr('traceSource')" :disabled="!latest.length && !draft.image">
          <q-list class="cutout-picker"
            ><div
              v-for="item in [
                ...(draft.image ? [{ image: draft.image, title: tr('backgroundLayer') }] : []),
                ...latest,
              ]"
              :key="item.image + item.title"
              class="cutout-choice"
            >
              <img loading="lazy" :src="thumbnailUrl(item.image)" alt="" />
              <strong>{{ item.title }}</strong>
              <div>
                <button v-close-popup @click="extract(item.image, 'wand')">{{ tr('wand') }}</button>
                <button v-close-popup @click="extract(item.image, 'mask')">
                  {{ tr('manualCutout') }}
                </button>
                <button
                  v-for="t in montageTools.filter((t) => t.type !== 'mask')"
                  :key="t.type"
                  v-close-popup
                  @click="insertSource(t.type, item.image)"
                >
                  {{ t.name }}
                </button>
              </div>
            </div></q-list
          >
        </Cmd>
      </template>
      <hr />
      <Cmd icon="done" :label="tr('done')" :disabled="loading" @click="save" />
    </template>
  </Ribbon>
</template>

<style scoped>
.swatch {
  width: 23px;
  height: 23px;
  border: 1px solid #0002;
  border-radius: 50%;
  cursor: pointer;
}
.chosen {
  outline: 2px solid #728198;
  outline-offset: 2px;
}
</style>
