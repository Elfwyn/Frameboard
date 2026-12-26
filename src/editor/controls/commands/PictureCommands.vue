<script setup lang="ts">
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import ImageControls from '@/media/images/ImageControls.vue'
import { thumbnailUrl } from '@/project/storage/images'
import { tr } from '@/app/i18n'
import { filters } from '@/media/images/filters'

import { inject } from 'vue'
import { EditorContext } from '@/editor/useEditor'

const { draft, loading, upload, latest, pickImage, changeImage, setFraming, setFilter, removeImage } =
  inject(EditorContext)!
</script>
<template>
  <Cmd
    icon="image"
    :label="tr(draft.image ? 'replaceImage' : 'loadImage')"
    :disabled="loading"
    @click="upload?.click()"
  />
  <Cmd icon="collections" :label="tr('gallery')" :disabled="!latest.length">
    <q-list
      ><q-item
        v-for="item in latest"
        :key="item.id"
        clickable
        v-close-popup
        @click="pickImage(item.image)"
        ><img
          loading="lazy"
          :src="thumbnailUrl(item.image)"
          width="64"
          height="40"
          style="object-fit: contain"
        />{{ item.title || tr('untitled') }}</q-item
      ></q-list
    >
  </Cmd>
  <template v-if="draft.image">
    <Cmd icon="tune" :label="tr('adjustImage')"
      ><ImageControls class="cue-fields" :look="draft.look" @patch="changeImage"
    /></Cmd>
    <Cmd icon="crop" :label="tr('cropImage')" @click="setFraming('crop')" />
    <Cmd icon="aspect_ratio" :label="tr('fillFrame')" @click="setFraming('fill')" />
    <Cmd icon="fit_screen" :label="tr('fitImage')" :disabled="!draft.crop" @click="setFraming('fit')" />
    <Cmd icon="filter_b_and_w" :label="tr('filters')" :disabled="loading"
      ><q-list
        ><q-item
          v-for="filter in filters"
          :key="filter"
          clickable
          v-close-popup
          @click="setFilter(filter)"
          >{{ tr(filter)
          }}<q-icon v-if="(draft.filter || 'originalImage') === filter" name="done" /></q-item></q-list
    ></Cmd>
    <Cmd icon="hide_image" :label="tr('removeImage')" @click="removeImage" />
  </template>
</template>
