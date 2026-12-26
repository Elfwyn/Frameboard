<script setup lang="ts">
import RibbonToggle from '@/ui/ribbon/RibbonToggle.vue'
import ColumnMenu from './ColumnMenu.vue'
import Options from './Options.vue'
import BoardRibbon from './BoardRibbon.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { tr } from '@/app/i18n'
import { audioAccept } from '@/media/audio/audioFormats'
import { inject } from 'vue'
import { AppContext } from '../useApp'

const {
  editor,
  rhythmOpen,
  loadTrack,
  openFile,
  ready,
  shown,
  annotated,
  past,
  future,
  option,
  galleryOpen,
  importing,
  toggleGallery,
  saveState,
  scenes,
  trackLoading,
  preview,
  audioInput,
  file,
} = inject(AppContext)!
</script>
<template>
  <header :inert="!!editor || rhythmOpen">
    <input
      type="file"
      ref="audioInput"
      hidden
      :accept="audioAccept"
      @change="loadTrack(($event.target as HTMLInputElement).files?.[0])"
    />
    <input ref="file" type="file" accept=".json" hidden @change="openFile" />

    <BoardRibbon />
    <div v-if="!ribbonVisible" class="topbar">
      <q-menu context-menu touch-position v-if="ready"><ColumnMenu v-model="shown" /></q-menu>
      <q-btn
        flat
        no-caps
        class="brand"
        icon="o_movie"
        label="Frameboard"
        icon-right="expand_more"
        :disable="!ready"
        :aria-label="tr('projectMenu')"
      >
        <q-menu
          ><Options
            v-model:shown="shown"
            v-model:annotated="annotated"
            :undo="!!past.length"
            :redo="!!future.length"
            @action="option"
        /></q-menu>
      </q-btn>
      <q-btn
        flat
        no-caps
        data-help="gallery"
        class="switch-view"
        :icon="galleryOpen ? 'o_view_agenda' : 'o_collections'"
        :label="tr(galleryOpen ? 'board' : 'gallery')"
        :disable="!ready || importing"
        @click="toggleGallery"
      />
      <q-space />
      <span class="status"><q-icon size="16px" :name="saveState.icon" />{{ saveState.label }}</span>
      <q-btn
        flat
        no-caps
        v-if="!galleryOpen"
        data-help="preview"
        class="preview"
        icon="play_arrow"
        :label="tr('preview')"
        :disable="!scenes.length || trackLoading"
        @click="preview"
      />
      <RibbonToggle />
      <q-btn round flat icon="more_horiz" :aria-label="tr('more')" :disable="!ready">
        <q-menu
          ><Options
            v-model:shown="shown"
            v-model:annotated="annotated"
            :undo="!!past.length"
            :redo="!!future.length"
            @action="option"
        /></q-menu>
      </q-btn>
    </div>
  </header>
</template>
