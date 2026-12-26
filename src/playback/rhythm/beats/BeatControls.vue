<script setup lang="ts">
import { tr } from '@/app/i18n'

import { seconds } from '@/project/timeline/time'
import { inject } from 'vue'
import { RhythmViewContext } from '../useRhythmView'

const {
  marks,
  selected,
  drag,
  nudge,
  remove,
  ask,
  commit,
  suggest,
  showSuggestions,
  analysis,
  bpm,
  stride,
  root,
  anchor,
  nearCuts,
  candidates,
  accept,
  apply,
  alignment,
  splitCount,
  props,
} = inject(RhythmViewContext)!
</script>
<template>
  <div class="controls">
    <div class="bar">
      <strong class="teal">{{ tr('beatMarks') }} · {{ marks.length }}</strong>
      <template v-if="selected !== undefined || drag">
        <q-btn dense flat icon="chevron_left" :aria-label="tr('earlier')" @click="nudge(-0.01)" />
        <span class="readout">{{ seconds(drag?.current ?? selected ?? 0) }} s</span>
        <q-btn dense flat icon="chevron_right" :aria-label="tr('later')" @click="nudge(0.01)" />
        <q-btn dense flat icon="delete_outline" :aria-label="tr('delete')" @click="remove" />
      </template>
      <q-space />
      <q-btn
        dense
        flat
        no-caps
        icon="delete_sweep"
        :disable="!marks.length"
        :label="tr('clearMarks')"
        @click="ask(tr('clearMarks'), tr('clearExplain'), () => commit([]))"
      />
      <q-btn
        dense
        no-caps
        data-help="beats"
        class="propose"
        :class="{ active: suggest }"
        icon="graphic_eq"
        :label="tr('proposals')"
        :icon-right="suggest ? 'expand_less' : 'expand_more'"
        unelevated
        @click="showSuggestions"
      />
    </div>
    <div data-help="beats" class="bar options" v-if="suggest">
      <span>{{ analysis.bpm ? tr('estimated', { bpm: String(analysis.bpm) }) : tr('noBeat') }}</span>
      <label><input v-model.number="bpm" type="number" step="0.1" min="30" max="300" /> BPM</label>
      <select
        v-model="stride"
        :aria-label="tr('beatSpacing')"
        @change="root?.focus({ preventScroll: true })"
      >
        <option v-for="n in [1, 2, 4, 8]" :value="n" :key="n">
          {{ n === 1 ? tr('eachBeat') : tr('nthBeat', { n: String(n) }) }}
        </option>
      </select>
      <q-btn
        flat
        dense
        no-caps
        :disable="anchor === undefined && selected === undefined"
        :label="anchor === undefined ? tr('anchorBeat') : tr('resetBeat')"
        @click="anchor = anchor === undefined ? selected : undefined"
      />
      <label
        ><input v-model="nearCuts" type="checkbox" @change="root?.focus({ preventScroll: true })" />
        {{ tr('nearCuts') }}</label
      >
      <q-space />
      <q-btn
        dense
        no-caps
        outline
        :label="tr('acceptBeats', { count: String(candidates.length) })"
        :disable="!candidates.length"
        @click="accept"
      />
    </div>
  </div>
  <div data-help="cuts" class="bar actions">
    <strong>{{ props.board.scenes.length }} {{ tr('scenes') }}</strong>
    <q-space />
    <q-btn
      outline
      no-caps
      class="generate"
      :disable="!marks.length"
      icon="add"
      :label="tr('makeScenes')"
      @click="apply('makeScenes')"
    />
    <q-btn
      outline
      no-caps
      class="align"
      :disable="!alignment.changed"
      icon="align_horizontal_center"
      :label="tr('alignMarks')"
      @click="apply('alignMarks')"
    />
    <q-btn
      unelevated
      no-caps
      class="split-at"
      :disable="!splitCount"
      icon="content_cut"
      :label="tr('splitAtMarks') + ' · ' + splitCount"
      @click="apply('splitAtMarks')"
    />
  </div>
</template>

<style scoped src="../studio.css"></style>
<style scoped src="./controls.css"></style>
