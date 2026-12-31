<script setup lang="ts">
import Ribbon from '@/ui/ribbon/Ribbon.vue'
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import ColumnMenu from './ColumnMenu.vue'
import GalleryCommands from './GalleryCommands.vue'
import SceneCommands from './SceneCommands.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { isTauri } from '@tauri-apps/api/core'
import { tr, languages, language, selectLanguage } from '@/app/i18n'
import { number } from '@/project/model'

import { inject } from 'vue'
import { AppContext } from '../useApp'

const {
  ready,
  editor,
  rhythmOpen,
  galleryOpen,
  concept,
  chosen,
  chosenIndex,
  board,
  past,
  future,
  saveState,
  importing,
  exporting,
  gallery,
  scenes,
  trackLoading,
  undo,
  toggleGallery,
  preview,
  option,
  openEditor,
  shown,
  annotated,
  composition,
  showStrips,
  toggleStrips,
  showMusic,
  playing,
  transport,
  trackLength,
  removeTrack,
} = inject(AppContext)!
</script>
<template>
  <Ribbon
    v-if="ready && ribbonVisible && !editor && !rhythmOpen"
    :tabs="
      galleryOpen
        ? ['gallery', 'picture', 'track', 'project']
        : ['board', 'scene', 'picture', 'track', 'project']
    "
    :context="
      galleryOpen ? concept?.title : chosen ? number(chosenIndex) + ' · ' + chosen.title : board.title
    "
    :can-undo="!!past.length"
    :can-redo="!!future.length"
    :status="saveState"
    :switch-to="galleryOpen ? 'board' : 'gallery'"
    :switch-disabled="importing || gallery?.picking"
    preview-label="preview"
    :preview-disabled="!scenes.length || trackLoading"
    @step="undo"
    @switch="toggleGallery"
    @preview="preview"
    v-slot="{ tab }"
  >
    <template v-if="tab === 'board'">
      <Cmd icon="add" :label="tr('newScene')" @click="option('add')" />
      <Cmd icon="o_edit" :label="tr('editSketch')" :disabled="!chosen" @click="openEditor(chosen)" />
      <hr />
      <Cmd icon="view_column" :label="tr('columns')"><ColumnMenu v-model="shown" /></Cmd>
      <Cmd
        icon="visibility"
        :label="tr(annotated ? 'hideMarks' : 'showMarks')"
        @click="annotated = !annotated"
      />
      <Cmd
        v-if="composition.spanning"
        icon="view_week"
        :label="tr('imageTracks')"
        :active="showStrips"
        @click="toggleStrips"
      />
    </template>
    <template v-else-if="tab === 'project'">
      <Cmd icon="note_add" data-help="save" :label="tr('newBoard')" @click="option('new')" />
      <Cmd icon="folder_open" data-help="save" :label="tr('openProject')" @click="option('open')" />
      <Cmd icon="file_download" data-help="save" :label="tr('exportProject')" @click="option('json')" />
      <hr />
      <Cmd icon="picture_as_pdf" data-help="share" :label="tr('pdf')" @click="option('pdf')" />
      <Cmd
        v-if="isTauri()"
        icon="movie"
        data-help="share"
        :label="tr('mp4Export')"
        :disabled="exporting || trackLoading || !scenes.length"
        @click="option('mp4')"
      />
      <Cmd
        v-if="isTauri()"
        icon="content_cut"
        data-help="clips"
        :label="tr('clipExport')"
        @click="option('clips')"
      />
      <hr />
      <Cmd
        v-if="isTauri()"
        class="open-settings"
        icon="settings"
        data-help="lanPort"
        :label="tr('settings')"
        @click="option('settings')"
      />
      <Cmd icon="translate" data-help="interface" :label="tr('language')"
        ><q-list
          ><q-item
            v-for="(label, code) in languages"
            :key="code"
            clickable
            v-close-popup
            @click="selectLanguage(code)"
            >{{ label }} <q-icon v-if="language === code" name="done" /></q-item></q-list
      ></Cmd>
      <Cmd
        icon="o_menu_book"
        data-help="interface"
        :label="tr('handbook')"
        @click="option('handbook')"
      />
    </template>
    <template v-else-if="tab === 'track'">
      <Cmd
        icon="library_music"
        data-help="music"
        :label="tr(board.track ? 'replaceTrack' : 'loadTrack')"
        @click="option('audio')"
      />
      <template v-if="board.track">
        <Cmd icon="visibility" :label="tr('showTrack')" @click="showMusic(false)" />
        <hr />
        <Cmd
          :icon="playing ? 'pause' : 'play_arrow'"
          :label="tr(playing ? 'pauseMusic' : 'playMusic')"
          :disabled="trackLoading"
          @click="transport.toggle()"
        />
        <Cmd icon="skip_previous" :label="tr('rewind')" @click="transport.seek(0)" />
        <Cmd
          icon="graphic_eq"
          data-help="rhythm"
          :label="tr('rhythm')"
          :disabled="trackLoading || trackLength < 0.03"
          @click="showMusic(true)"
        />
        <hr />
        <Cmd icon="delete_outline" :label="tr('removeTrack')" @click="removeTrack" />
      </template>
    </template>
    <template v-else-if="galleryOpen">
      <GalleryCommands :tab="tab" />
    </template>
    <template v-else-if="chosen">
      <SceneCommands :tab="tab" />
    </template>
    <Cmd v-else icon="add" :label="tr('newScene')" @click="option('add')" />
  </Ribbon>
</template>
