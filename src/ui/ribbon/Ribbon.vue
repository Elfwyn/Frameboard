<script setup lang="ts">
import HistoryButtons from '../HistoryButtons.vue'
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { tr } from '@/app/i18n'
import { toggleRibbon } from './visibility'

type Tab = Parameters<typeof tr>[0]
const props = defineProps<{
  tabs: Tab[]
  context?: string
  selection?: object
  canUndo: boolean
  canRedo: boolean
  status?: { label: string; icon: string; warning?: boolean }
  switchTo?: 'gallery' | 'board'
  switchDisabled?: boolean
  previewLabel?: 'preview' | 'draftPreview'
  previewDisabled?: boolean
}>()
defineEmits<{ step: [redo: boolean]; switch: []; preview: [] }>()
const tab = ref(props.tabs[0])
const row = ref<HTMLElement>()
const items = ref<HTMLElement>()
const before = ref(false)
const after = ref(false)
/**
 * Refresh the ribbon overflow indicators.
 * @returns Nothing.
 */
function edges() {
  const el = row.value
  if (!el) return
  before.value = el.scrollLeft > 1
  after.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}
/**
 * Scroll the ribbon by one visible page.
 * @param sign - Scroll direction.
 * @returns Nothing.
 */
function pageBy(sign: number) {
  const el = row.value
  if (!el) return
  el.scrollBy({ left: sign * el.clientWidth * 0.8, behavior: 'smooth' })
}
let resize: ResizeObserver
onMounted(() => {
  resize = new ResizeObserver(edges)
  resize.observe(row.value!)
  resize.observe(items.value!)
})
onUnmounted(() => resize.disconnect())
watch([() => props.tabs[0], () => props.selection], ([value]) => (tab.value = value))
watch([tab, () => props.selection], async () => {
  await nextTick()
  row.value?.scrollTo(0, 0)
})
/**
 * Translate wheel input into horizontal ribbon movement.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function scroll(e: WheelEvent) {
  const el = row.value
  if (!el) return
  if (el.scrollWidth <= el.clientWidth || !e.deltaY || e.ctrlKey) return
  e.preventDefault()
  el.scrollLeft += e.deltaY * (e.deltaMode ? 32 : 1)
}
</script>
<template>
  <Teleport to="body"
    ><nav class="app-ribbon" :aria-label="tr('ribbon')" @keydown.space.stop>
      <div class="ribbon-head">
        <HistoryButtons :can-undo="canUndo" :can-redo="canRedo" @step="$emit('step', $event)" />
        <div class="ribbon-tabs">
          <button
            type="button"
            v-for="name in tabs"
            :key="name"
            :data-tab="name"
            :aria-pressed="tab === name"
            @click="tab = name"
          >
            {{ tr(name) }}
          </button>
        </div>
        <select v-model="tab" class="ribbon-select" :aria-label="tr('ribbon')">
          <option v-for="name in tabs" :key="name" :value="name">{{ tr(name) }}</option>
        </select>
        <span class="ribbon-context" :title="context">{{ context }}</span>
        <span
          v-if="status"
          class="status"
          :title="status.label"
          :aria-label="status.label"
          role="status"
          :class="{ warning: status.warning }"
        >
          <q-icon size="16px" :name="status.icon" /><span class="status-text">{{ status.label }}</span>
        </span>
        <button
          v-if="switchTo"
          type="button"
          class="switch-view ribbon-action"
          :data-help="switchTo === 'board' ? 'scenes' : 'gallery'"
          :title="tr(switchTo)"
          :aria-label="tr(switchTo)"
          :disabled="switchDisabled"
          @click="$emit('switch')"
        >
          <q-icon :name="switchTo === 'board' ? 'o_view_agenda' : 'o_collections'" />
          <span class="action-text">{{ tr(switchTo) }}</span>
        </button>
        <button
          v-if="previewLabel"
          type="button"
          class="preview ribbon-action"
          data-help="preview"
          :title="tr(previewLabel)"
          :aria-label="tr(previewLabel)"
          :disabled="previewDisabled"
          @click="$emit('preview')"
        >
          <q-icon name="play_arrow" /><span class="action-text">{{ tr(previewLabel) }}</span>
        </button>
        <button
          type="button"
          class="fold-ribbon"
          :title="tr('hideRibbon') + ' · Ctrl + F1'"
          :aria-label="tr('hideRibbon')"
          @click="toggleRibbon"
        >
          <q-icon name="keyboard_arrow_up" />
        </button>
      </div>
      <div class="ribbon-scroll" ref="row" @wheel="scroll" @scroll="edges">
        <div class="ribbon-body" ref="items"><slot :tab="tab" /></div>
      </div>
      <button v-if="before" class="ribbon-page prev" :aria-label="tr('previous')" @click="pageBy(-1)">
        <q-icon name="chevron_left" />
      </button>
      <button v-if="after" class="ribbon-page next" :aria-label="tr('next')" @click="pageBy(1)">
        <q-icon name="chevron_right" />
      </button></nav
  ></Teleport>
</template>
<style src="./Ribbon.css"></style>
