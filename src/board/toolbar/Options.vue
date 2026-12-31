<script setup lang="ts">
import { inject } from 'vue'
import { AppContext } from '../useApp'
import ColumnMenu from './ColumnMenu.vue'
import { ribbonVisible, toggleRibbon } from '@/ui/ribbon/visibility'
import { isTauri } from '@tauri-apps/api/core'
import { tr, languages, language, selectLanguage } from '@/app/i18n'
import { type Column } from '@/project/columns'

const { exporting, trackLoading, scenes } = inject(AppContext)!
const shown = defineModel<Column[]>('shown', { required: true })
const annotated = defineModel<boolean>('annotated', { required: true })
defineProps<{ undo: boolean; redo: boolean }>()
const emit = defineEmits<{ action: [type: string] }>()
</script>
<template>
  <q-list>
    <q-item clickable v-close-popup @click="emit('action', 'add')"
      ><q-icon name="add" />{{ tr('newScene') }}</q-item
    >
    <q-item data-help="music" clickable v-close-popup @click="emit('action', 'audio')"
      ><q-icon name="o_music_note" />{{ tr('loadTrack') }}</q-item
    >
    <q-item clickable
      ><q-icon name="o_view_column" />{{ tr('columns') }}<q-space /><q-icon name="chevron_right" />
      <q-menu anchor="top end" self="top start"><ColumnMenu v-model="shown" /></q-menu>
    </q-item>
    <q-item clickable v-close-popup @click="annotated = !annotated"
      ><q-icon :name="annotated ? 'o_visibility_off' : 'o_visibility'" />{{
        annotated ? tr('hideMarks') : tr('showMarks')
      }}</q-item
    >
    <q-item clickable v-close-popup @click="toggleRibbon"
      ><q-icon name="view_compact" />{{ tr(ribbonVisible ? 'hideRibbon' : 'showRibbon') }}</q-item
    >
    <q-item
      v-if="isTauri()"
      clickable
      v-close-popup
      class="open-settings"
      data-help="lanPort"
      @click="emit('action', 'settings')"
    >
      <q-icon name="settings" />{{ tr('settings') }}
    </q-item>
    <q-item clickable class="language-menu">
      <q-icon name="translate" />{{ tr('language') }}<q-space /><q-icon name="chevron_right" />
      <q-menu anchor="top end" self="top start">
        <q-list role="menu">
          <q-item
            v-for="(label, code) in languages"
            :key="code"
            clickable
            v-close-popup="2"
            :lang="code"
            role="menuitemradio"
            :aria-checked="language === code"
            @click="selectLanguage(code)"
          >
            {{ label }}<q-space /><q-icon v-if="language === code" name="done" />
          </q-item>
        </q-list>
      </q-menu>
    </q-item>
    <q-separator />
    <q-item clickable v-close-popup :disable="!undo" @click="emit('action', 'undo')"
      ><q-icon name="undo" />{{ tr('undo') }}</q-item
    >
    <q-item clickable v-close-popup :disable="!redo" @click="emit('action', 'redo')"
      ><q-icon name="redo" />{{ tr('redo') }}</q-item
    >
    <q-separator />
    <q-item data-help="share" clickable v-close-popup @click="emit('action', 'pdf')"
      ><q-icon name="o_picture_as_pdf" />{{ tr('pdf') }}</q-item
    >
    <q-item
      v-if="isTauri()"
      data-help="share"
      clickable
      v-close-popup
      :disable="exporting || trackLoading || !scenes.length"
      @click="emit('action', 'mp4')"
    >
      <q-icon name="movie" />{{ tr('mp4Export') }}
    </q-item>
    <q-item v-if="isTauri()" data-help="clips" clickable v-close-popup @click="emit('action', 'clips')">
      <q-icon name="content_cut" />{{ tr('clipExport') }}
    </q-item>
    <q-item data-help="save" clickable v-close-popup @click="emit('action', 'json')"
      ><q-icon name="o_file_download" />{{ tr('exportProject') }}</q-item
    >
    <q-item data-help="save" clickable v-close-popup @click="emit('action', 'open')"
      ><q-icon name="o_folder_open" />{{ tr('openProject') }}</q-item
    >
    <q-item data-help="save" clickable v-close-popup @click="emit('action', 'new')"
      ><q-icon name="o_note_add" />{{ tr('newBoard') }}</q-item
    >
    <q-separator />
    <q-item clickable v-close-popup class="open-handbook" @click="emit('action', 'handbook')">
      <q-icon name="o_menu_book" />{{ tr('handbook') }}<q-space /><small>F1</small>
    </q-item>
  </q-list>
</template>
