<script setup lang="ts">
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import { tr } from '@/app/i18n'
import { number } from '@/project/model'
import { inject } from 'vue'
import { AppContext } from '../useApp'

defineProps<{ tab: string }>()
const { concept, importing, gallery, board, placeConcept, scenes, removeConcept } = inject(AppContext)!
</script>
<template>
  <template v-if="tab === 'gallery' || !concept">
    <Cmd
      icon="add_photo_alternate"
      :label="tr('addConcept')"
      :disabled="importing"
      @click="gallery?.addImages()"
    />
    <Cmd
      icon="movie"
      data-help="import"
      :label="tr('importVideo')"
      :disabled="importing || gallery?.picking"
      @click="gallery?.pick()"
    />
    <Cmd
      icon="folder_open"
      data-help="import"
      :label="tr('folder')"
      :disabled="importing || gallery?.picking"
      @click="gallery?.pickFolder()"
    />
  </template>
  <template v-if="concept">
    <hr v-if="tab === 'gallery'" />
    <select
      :value="concept.id"
      :aria-label="tr('picture')"
      @change="gallery?.select(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="(c, i) in board.gallery" :value="c.id" :key="c.id">
        {{ number(i) }} · {{ c.title }}
      </option>
    </select>
    <Cmd icon="zoom_in" :label="tr('enlargeImage')" @click="gallery?.enlarge(concept.id)" />
    <Cmd icon="add" :label="tr('placeConcept')" @click="placeConcept(concept)" />
    <Cmd icon="o_movie" :label="tr('replaceConcept')" :disabled="!scenes.length">
      <q-list
        ><q-item
          v-for="(s, n) in scenes"
          :key="s.id"
          clickable
          v-close-popup
          @click="placeConcept(concept, s)"
        >
          {{ number(n) }} · {{ s.title || tr('untitled') }}
        </q-item></q-list
      >
    </Cmd>
    <Cmd
      v-if="concept.video"
      icon="movie"
      :label="tr('findVideoFrame')"
      @click="gallery?.pick(concept)"
    />
    <Cmd icon="delete_outline" :label="tr('removeConcept')" @click="removeConcept(concept)" />
  </template>
</template>
