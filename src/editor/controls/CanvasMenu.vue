<script setup lang="ts">
import CueFields from '../layers/CueFields.vue'
import MarkCommands from './commands/MarkCommands.vue'
import ImageCommands from './commands/ImageCommands.vue'
import { tr } from '@/app/i18n'
import { helpTopic } from '@/handbook/help'
import { inject } from 'vue'
import { EditorContext } from '../useEditor'

const {
  wand,
  context,
  closeMenu,
  beforeCrop,
  endCrop,
  draft,
  patchCamera,
  runPreview,
  selectedLevel,
  mark,
  palette,
  penColor,
  recolor,
  stroke,
  resize,
  remove,
  canUndo,
  undo,
  canRedo,
  scale,
  reset,
  emit,
  helpScreen,
  menu,
} = inject(EditorContext)!
</script>
<template>
  <q-menu
    v-if="!wand"
    ref="menu"
    class="editor-menu"
    max-height="calc(100dvh - 16px)"
    context-menu
    touch-position
    self="center start"
    no-refocus
    @before-show="context"
    @before-hide="closeMenu"
  >
    <q-list v-if="beforeCrop">
      <q-item clickable v-close-popup @click="endCrop()"
        ><q-icon name="done" />{{ tr('applyCrop') }}</q-item
      >
      <q-item clickable v-close-popup @click="endCrop(true)"
        ><q-icon name="close" />{{ tr('cancel') }}</q-item
      >
    </q-list>
    <q-list v-else>
      <MarkCommands />
      <q-item
        v-if="draft.marks.some((m) => ['arrow', 'start', 'zoom'].includes(m.type))"
        clickable
        class="camera-menu"
        data-help="cue"
      >
        <q-icon name="o_videocam" />{{ tr('cameraTiming') }}<q-space /><q-icon name="chevron_right" />
        <q-menu anchor="top end" self="top start"
          ><div class="cue-fields" data-help-panel="cue">
            <CueFields
              :cue="draft.cameraCue || {}"
              :duration="draft.duration"
              :pan="draft.marks.some((m) => m.type === 'arrow')"
              @patch="patchCamera"
            /></div
        ></q-menu>
      </q-item>
      <q-item clickable v-close-popup @click="runPreview"
        ><q-icon name="play_arrow" />{{ tr('draftPreview') }}<q-space /><small>R</small></q-item
      >
      <q-item v-if="!selectedLevel" clickable
        ><q-icon name="o_palette" />{{ mark ? tr('lineStyle') : tr('penStyle') }}<q-space /><q-icon
          name="chevron_right"
        />
        <q-menu anchor="top end" self="top start">
          <div class="q-pa-md">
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
        </q-menu>
      </q-item>
      <q-item v-if="mark" clickable v-close-popup @click="remove"
        ><q-icon name="o_delete" />{{ tr('deleteSelection') }}<q-space /><small>{{
          tr('del')
        }}</small></q-item
      >
      <q-separator />
      <ImageCommands />
      <q-separator />
      <q-item clickable v-close-popup :disable="!canUndo" @click="undo()"
        ><q-icon name="undo" />{{ tr('undo') }}<q-space /><small>{{ tr('undoKey') }}</small></q-item
      >
      <q-item clickable v-close-popup :disable="!canRedo" @click="undo(true)"
        ><q-icon name="redo" />{{ tr('redo') }}<q-space /><small>{{ tr('redoKey') }}</small></q-item
      >
      <q-item clickable v-close-popup :disable="scale === 1" @click="reset"
        ><q-icon name="fit_screen" />{{ tr('resetView') }}<q-space /><small>0</small></q-item
      >
      <q-item clickable v-close-popup @click="emit('close')"
        ><q-icon name="close" />{{ tr('discard') }}</q-item
      >
      <q-item clickable v-close-popup class="open-handbook" @click="helpTopic = helpScreen">
        <q-icon name="o_menu_book" />{{ tr('handbook') }}<q-space /><small>F1</small>
      </q-item>
    </q-list>
  </q-menu>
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
small {
  color: #797b84;
}
</style>
