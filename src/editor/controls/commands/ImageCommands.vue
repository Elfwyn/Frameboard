<script setup lang="ts">
import ImageControls from '@/media/images/ImageControls.vue'
import { tr } from '@/app/i18n'
import TransitionCommands from './TransitionCommands.vue'
import { filters } from '@/media/images/filters'

import { inject } from 'vue'
import { EditorContext } from '@/editor/useEditor'

const { loading, upload, draft, changeImage, setFraming, setFilter, removeImage } =
  inject(EditorContext)!
</script>
<template>
  <q-item clickable v-close-popup :disable="loading" @click="upload?.click()"
    ><q-icon name="o_image" />{{ draft.image ? tr('replaceImage') : tr('loadImage') }}</q-item
  >
  <template v-if="draft.image">
    <q-item clickable data-help="look" class="adjust-image">
      <q-icon name="tune" />{{ tr('adjustImage') }}<q-space /><q-icon name="chevron_right" />
      <q-menu anchor="top end" self="top start">
        <ImageControls class="cue-fields" :look="draft.look" @patch="changeImage" />
      </q-menu>
    </q-item>
    <q-item clickable data-help="crop" :disable="loading" @click="setFraming('crop')"
      ><q-icon name="crop" />{{ tr('cropImage') }}</q-item
    >
    <q-item clickable data-help="crop" :disable="loading" @click="setFraming('fill')"
      ><q-icon name="aspect_ratio" />{{ tr('fillFrame') }}</q-item
    >
    <q-item v-if="draft.crop" clickable :disable="loading" @click="setFraming('fit')"
      ><q-icon name="fit_screen" />{{ tr('fitImage') }}</q-item
    >
    <q-item clickable :disable="loading" class="filter-menu" data-help="crop">
      <q-icon name="o_filter_b_and_w" />{{ tr('filters') }}<q-space /><q-icon name="chevron_right" />
      <q-menu anchor="top end" self="top start">
        <q-list>
          <q-item
            v-for="filter in filters"
            :key="filter"
            :data-filter="filter"
            data-help-panel="crop"
            clickable
            v-close-popup="2"
            @click="setFilter(filter)"
          >
            {{ tr(filter) }}<q-space /><q-icon
              v-if="(draft.filter || 'originalImage') === filter"
              name="done"
            />
          </q-item>
        </q-list>
      </q-menu>
    </q-item>
  </template>
  <q-item v-if="draft.image" clickable v-close-popup :disable="loading" @click="removeImage"
    ><q-icon name="o_hide_image" />{{ tr('removeImage') }}</q-item
  >
  <q-item clickable data-help="transition">
    <q-icon name="o_gradient" />{{ tr('transition') }}<q-space /><q-icon name="chevron_right" />
    <q-menu anchor="top end" self="top start">
      <TransitionCommands />
    </q-menu>
  </q-item>
</template>
