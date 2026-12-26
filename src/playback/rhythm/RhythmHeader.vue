<script setup lang="ts">
import Ribbon from '@/ui/ribbon/Ribbon.vue'
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import RibbonToggle from '@/ui/ribbon/RibbonToggle.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { tr } from '@/app/i18n'
import { inject } from 'vue'
import { RhythmViewContext } from './useRhythmView'

const {
  history,
  emit,
  playing,
  toggle,
  audition,
  zoom,
  changeZoom,
  maxZoom,
  addBeat,
  suggest,
  showSuggestions,
  nudge,
  selected,
  remove,
  marks,
  ask,
  commit,
  candidates,
  accept,
  apply,
  alignment,
  splitCount,
  props,
} = inject(RhythmViewContext)!
</script>
<template>
  <Ribbon
    v-if="ribbonVisible"
    :tabs="['rhythm', 'beatMarks', 'scenes']"
    :context="props.board.track?.label"
    :can-undo="props.canUndo"
    :can-redo="props.canRedo"
    :status="{
      label: tr(props.failed ? 'unsaved' : props.saving ? 'saving' : 'saved'),
      icon: props.failed ? 'o_error_outline' : props.saving ? 'sync' : 'done',
      warning: props.failed,
    }"
    switch-to="board"
    @step="history"
    @switch="emit('close')"
    v-slot="{ tab }"
  >
    <template v-if="tab === 'rhythm'">
      <Cmd
        :icon="playing ? 'pause' : 'play_arrow'"
        :label="tr(playing ? 'pauseMusic' : 'playMusic')"
        @click="toggle"
      />
      <Cmd icon="headphones" :label="tr('audition')" @click="audition" />
      <Cmd icon="zoom_out" :label="tr('zoomOut')" :disabled="zoom <= 1" @click="changeZoom(0.5)" />
      <Cmd icon="zoom_in" :label="tr('zoomIn')" :disabled="zoom >= maxZoom" @click="changeZoom(2)" />
      <Cmd icon="fit_screen" :label="tr('fitSong')" @click="changeZoom(1 / zoom)" />
    </template>
    <template v-if="tab !== 'scenes'">
      <Cmd icon="add_location_alt" :label="tr('addBeat')" @click="addBeat" />
      <Cmd icon="graphic_eq" :label="tr('proposals')" :active="suggest" @click="showSuggestions" />
    </template>
    <template v-if="tab === 'beatMarks'">
      <Cmd icon="chevron_left" :label="tr('earlier')" @click="nudge(-0.01)" />
      <Cmd icon="chevron_right" :label="tr('later')" @click="nudge(0.01)" />
      <Cmd
        icon="delete_outline"
        :label="tr('delete')"
        :disabled="selected === undefined"
        @click="remove"
      />
      <Cmd
        icon="delete_sweep"
        :label="tr('clearMarks')"
        :disabled="!marks.length"
        @click="ask(tr('clearMarks'), tr('clearExplain'), () => commit([]))"
      />
      <Cmd
        v-if="suggest"
        icon="done"
        :label="tr('acceptBeats', { count: String(candidates.length) })"
        :disabled="!candidates.length"
        @click="accept"
      />
    </template>
    <template v-if="tab === 'scenes'">
      <Cmd icon="add" :label="tr('makeScenes')" :disabled="!marks.length" @click="apply('makeScenes')" />
      <Cmd
        icon="align_horizontal_center"
        :label="tr('alignMarks')"
        :disabled="!alignment.changed"
        @click="apply('alignMarks')"
      />
      <Cmd
        icon="content_cut"
        :label="tr('splitAtMarks')"
        :disabled="!splitCount"
        @click="apply('splitAtMarks')"
      />
    </template>
  </Ribbon>
  <div v-else class="bar mast">
    <RibbonToggle />
    <q-btn flat dense no-caps icon="arrow_back" :label="tr('board')" @click="emit('close')" />
    <i />
    <strong>{{ tr('rhythm') }}</strong>
    <span class="filename">{{ props.board.track?.label }}</span>
    <q-space />
    <small :class="{ warn: props.failed }">{{
      tr(props.failed ? 'unsaved' : props.saving ? 'saving' : 'saved')
    }}</small>
    <q-btn
      dense
      flat
      icon="undo"
      :disable="!props.canUndo"
      :title="tr('undo')"
      :aria-label="tr('undo')"
      @click="history(false)"
    />
    <q-btn
      dense
      flat
      icon="redo"
      :disable="!props.canRedo"
      :title="tr('redo')"
      :aria-label="tr('redo')"
      @click="history(true)"
    />
  </div>
</template>

<style scoped src="./studio.css"></style>
<style scoped src="./beats/controls.css"></style>
