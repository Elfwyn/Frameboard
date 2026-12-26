<script setup lang="ts">
import TrackCell from './TrackCell.vue'
import ColumnMenu from '../toolbar/ColumnMenu.vue'
import Editor from '@/editor/Editor.vue'
import SceneRow from './SceneRow.vue'
import { tr } from '@/app/i18n'
import { stamp } from '@/project/timeline/time'
import { inject } from 'vue'
import { AppContext } from '../useApp'

const {
  shown,
  active,
  layout,
  editor,
  identifyColumn,
  composition,
  showStrips,
  toggleStrips,
  audioInput,
  currentColumn,
  board,
  play,
  focused,
  rhythmOpen,
  scenes,
  liveEditor,
  drawingChanged,
  previewDraft,
  updateScene,
  trackLength,
  timing,
  galleryOpen,
} = inject(AppContext)!
</script>
<template>
  <section
    v-show="!galleryOpen"
    class="sheet"
    :class="{ musical: shown.includes('track'), 'no-notes': !active.length }"
    :style="{ '--grid': layout, '--count': active.length }"
  >
    <div class="sheet-inner">
      <div
        class="grid headings"
        :inert="!!editor"
        :title="tr('columnHint')"
        @contextmenu.capture="identifyColumn"
        @touchstart.passive="identifyColumn"
      >
        <div class="counter">{{ tr('num') }}</div>
        <div class="art-head">
          <button
            v-if="composition.spanning"
            class="toggle-strips"
            :aria-pressed="showStrips"
            :title="tr('imageTracks')"
            @click="toggleStrips"
          >
            <q-icon name="view_week" />{{ tr('imageTracks') }}</button
          >{{ tr('picture') }}
        </div>
        <div v-for="key in active" :key="key" :data-column="key">
          <button
            v-if="key === 'track'"
            class="track-title"
            :title="tr('loadOrReplace')"
            @click="audioInput?.click()"
          >
            {{ tr('track') }}
          </button>
          <template v-else>{{ tr(key) }}</template>
        </div>
        <div class="time-head">{{ tr('duration') }}</div>
        <q-menu context-menu touch-position self="center start">
          <ColumnMenu v-model="shown" :current="currentColumn" />
        </q-menu>
      </div>
      <div v-if="board.track && shown.includes('track') && board.offset > 0" class="grid remainder">
        <div class="extra-notice">{{ tr('leadIn') }}</div>
        <div class="track">
          <TrackCell
            :start="0"
            :end="board.offset"
            :row="-1"
            :markers="board.track?.markers"
            :follow="play === undefined && !focused && !rhythmOpen"
          />
        </div>
      </div>
      <template v-for="(s, i) in scenes" :key="s.id">
        <SceneRow :s="s" :i="i" />
        <Editor
          v-if="editor && editor.id === s.id"
          :ref="(el) => (liveEditor = el as InstanceType<typeof Editor>)"
          @changed="drawingChanged"
          :scene="scenes[i]"
          :scenes="scenes"
          :gallery="board.gallery || []"
          :previewing="play !== undefined"
          :strips="composition.strips[i]"
          @preview="previewDraft(i, $event)"
          :draft="editor"
          @update:draft="editor = $event"
          @close="editor = undefined"
          @save="updateScene"
        />
      </template>
      <div
        v-if="board.track && shown.includes('track') && trackLength > timing.total"
        class="grid remainder"
      >
        <div class="extra-notice">{{ tr('noScene') }} · {{ stamp(trackLength - timing.total) }}</div>
        <div class="track">
          <TrackCell
            :start="timing.total"
            :end="trackLength"
            :row="scenes.length"
            :markers="board.track?.markers"
            :follow="play === undefined && !focused && !rhythmOpen"
          />
        </div>
      </div>
    </div>
  </section>
</template>
