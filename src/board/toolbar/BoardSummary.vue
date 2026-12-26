<script setup lang="ts">
import TrackBar from '../sheet/TrackBar.vue'
import Gallery from '@/media/gallery/Gallery.vue'
import Options from './Options.vue'
import { tr } from '@/app/i18n'
import { stamp } from '@/project/timeline/time'
import { inject } from 'vue'
import { AppContext } from '../useApp'

const {
  editor,
  board,
  renameBoard,
  title,
  galleryOpen,
  scenes,
  timing,
  shown,
  annotated,
  past,
  future,
  option,
  importing,
  importConcepts,
  videoOpen,
  appendConcepts,
  removeConcept,
  placeConcept,
  renameConcept,
  rhythmOpen,
  removeTrack,
  audioInput,
  revealTrack,
  trackLoading,
  gallery,
} = inject(AppContext)!
</script>
<template>
  <section class="summary" :inert="!!editor">
    <div class="intro">
      <h1>
        <span class="title-sizer" :data-title="board.title || tr('untitled')">
          <input
            ref="title"
            size="1"
            :placeholder="tr('untitled')"
            :value="board.title"
            :aria-label="tr('boardTitle')"
            @input="renameBoard"
            @keydown.enter="!$event.isComposing && title?.blur()"
          />
        </span>
      </h1>
    </div>
    <div v-if="galleryOpen" class="meta">
      <span
        >{{ tr('conceptCount') }} <b>{{ board.gallery?.length || 0 }}</b></span
      >
    </div>
    <div v-else class="meta">
      <span
        >{{ tr('scenes') }} <b>{{ String(scenes.length).padStart(2, '0') }}</b></span
      >
      <span
        >{{ tr('length') }} <b>{{ stamp(timing.total) }}</b></span
      >
      <span>{{ tr('format') }} <b>16:9</b></span>
    </div>
    <div class="stamp">{{ tr(galleryOpen ? 'gallery' : 'board') }}</div>
    <q-menu context-menu touch-position self="center start"
      ><Options
        v-model:shown="shown"
        v-model:annotated="annotated"
        :undo="!!past.length"
        :redo="!!future.length"
        @action="option"
    /></q-menu>
  </section>
  <Gallery
    ref="gallery"
    v-if="galleryOpen"
    :items="board.gallery || []"
    :scenes="scenes"
    :busy="importing"
    @import="importConcepts"
    @video="videoOpen = $event"
    @grab="appendConcepts"
    @remove="removeConcept"
    @place="placeConcept"
    @rename="renameConcept"
  />
  <TrackBar
    v-if="board.track && !editor && !galleryOpen"
    :label="board.track.label"
    :visible="shown.includes('track') && shown.includes('lyrics')"
    @rhythm="rhythmOpen = true"
    @remove="removeTrack"
    @replace="audioInput?.click()"
    @reveal="revealTrack"
  />
  <div v-if="!board.track && trackLoading" class="track-loading">{{ tr('readingTrack') }}</div>
</template>
