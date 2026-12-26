<script setup lang="ts">
import { thumbnailUrl } from '@/project/storage/images'
import { tr } from '@/app/i18n'
import type { Events } from './bindings'
defineProps<{ sources: { image: string; title: string }[] }>()
const emit = defineEmits<Pick<Events, 'extract'>>()
</script>
<template>
  <button v-if="sources.length" class="cutout-add" data-help="wand">
    <q-icon name="content_cut" />{{ tr('traceSource') }}<q-space /><q-icon name="expand_more" />
    <q-menu anchor="bottom right" self="top right" no-refocus>
      <div class="cutout-picker" data-help-panel="wand">
        <strong>{{ tr('newCutout') }}</strong>
        <div v-for="{ image, title } in sources" :key="image" class="cutout-choice">
          <img loading="lazy" :src="thumbnailUrl(image)" alt="" draggable="false" />
          <strong :title="title">{{ title }}</strong>
          <div>
            <button v-close-popup class="quick-wand" @click="emit('extract', image, 'wand')">
              <q-icon name="auto_fix_high" />{{ tr('wand') }}
            </button>
            <button v-close-popup class="quick-trace" @click="emit('extract', image, 'mask')">
              <q-icon name="gesture" />{{ tr('manualCutout') }}
            </button>
          </div>
        </div>
      </div>
    </q-menu>
  </button>
</template>
<style scoped src="./panel.css"></style>
