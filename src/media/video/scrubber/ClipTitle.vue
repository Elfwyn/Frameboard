<script setup lang="ts">
import { tr } from '@/app/i18n'
import { inject } from 'vue'
import { VideoScrubberContext } from './useVideoScrubber'

const {
  saving,
  emit,
  chapters,
  activeChapter,
  jumpChapter,
  chapterOptions,
  chapterSelect,
  captured,
  props,
} = inject(VideoScrubberContext)!
</script>
<template>
  <div class="clip-title">
    <q-btn
      v-if="props.canBrowse"
      flat
      round
      class="browse-titles"
      icon="folder_open"
      :disable="saving"
      :title="tr('folderVideos')"
      :aria-label="tr('folderVideos')"
      @click="emit('browse')"
    />
    <q-icon v-else name="movie" size="21px" />
    <b :title="props.clip.relative || props.clip.file">{{ props.clip.file }}</b>
    <div v-if="chapters.length" class="chapter-controls" data-help="import" @wheel.stop>
      <q-btn
        flat
        round
        icon="skip_previous"
        :aria-label="tr('prevChapter')"
        :title="tr('prevChapter')"
        :disable="activeChapter <= 0"
        @click="jumpChapter(activeChapter - 1)"
      />
      <q-select
        ref="chapterSelect"
        class="chapter-select"
        dark
        dense
        borderless
        behavior="menu"
        popup-content-class="chapter-options"
        options-selected-class="chapter-current"
        :aria-label="tr('chapters')"
        :model-value="chapterOptions[activeChapter] ?? null"
        :display-value="chapterOptions[activeChapter]?.label ?? tr('chapters')"
        :options="chapterOptions"
        @update:model-value="jumpChapter($event.value)"
        @popup-hide="chapterSelect?.blur()"
      />
      <q-btn
        flat
        round
        icon="skip_next"
        :aria-label="tr('nextChapter')"
        :title="tr('nextChapter')"
        :disable="activeChapter >= chapters.length - 1"
        @click="jumpChapter(activeChapter + 1)"
      />
    </div>
    <span>{{ tr('capturedCount', { n: String(captured.size) }) }}</span>
    <q-btn round flat icon="close" :disable="saving" :aria-label="tr('close')" @click="emit('close')" />
  </div>
</template>

<style scoped src="./preview.css"></style>
