<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { tr } from './i18n'
import HistoryButtons from './HistoryButtons.vue'
import { toggleRibbon } from './ribbon'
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
function edges() {
  const el = row.value
  if (!el) return
  before.value = el.scrollLeft > 1
  after.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}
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
<style>
:root {
  --ribbon-height: 0px;
}
html:has(.app-ribbon) {
  --ribbon-height: 104px;
  scroll-padding-top: var(--ribbon-height);
}
.ribbon-space {
  padding-top: var(--ribbon-height);
}
.app-ribbon {
  position: fixed;
  inset: 0 0 auto;
  z-index: 100;
  height: var(--ribbon-height);
  background: #fffef9;
  color: #292b29;
  border-bottom: 1px solid #c9c9c1;
  box-shadow: 0 3px 9px #25272312;
  font-family: 'Inter Variable', 'Klee One', sans-serif;
  letter-spacing: normal;
}
.ribbon-head,
.ribbon-body,
.ribbon-tabs {
  display: flex;
  align-items: center;
}
.ribbon-head {
  height: 34px;
  background: #f3f2eb;
  border-bottom: 1px solid #dadbd4;
  padding-inline: 12px;
  gap: 8px;
}
.ribbon-tabs {
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 1;
}
.ribbon-tabs button {
  font-size: 13px;
  font-weight: 550;
  padding: 6px 13px 4px;
  line-height: 20px;
  white-space: nowrap;
  border-bottom: 3px solid transparent;
}
.ribbon-tabs button[aria-pressed='true'] {
  color: #145c54;
  border-bottom-color: #17665e;
  background: #fffef9;
}
.ribbon-tabs button:hover,
.fold-ribbon:hover {
  background: #dde7df;
}
.ribbon-head .history-buttons {
  border-right: 1px solid #d5d5cd;
  padding-right: 7px;
}
.ribbon-head .status {
  display: flex;
  flex: none;
  margin: 0;
  white-space: nowrap;
}
.ribbon-head .status.warning {
  color: #aa3124;
}
.ribbon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  gap: 5px;
  font-size: 13px;
  font-weight: 550;
  line-height: 1;
  height: 27px;
  border-radius: 5px;
  padding: 0 9px;
  color: #145c54;
}
.ribbon-action .q-icon {
  font-size: 18px;
  margin: 0;
}
.ribbon-action:hover {
  background: #dde7df;
}
.ribbon-action.preview {
  background: #17665e;
  color: white;
}
.ribbon-action.preview:hover {
  background: #104e47;
}
.ribbon-action:disabled {
  opacity: 0.45;
}
.ribbon-select {
  display: none;
  border: 1px solid #bdc5bd;
  border-radius: 5px;
  background: #fffef9;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: #145c54;
  min-width: 0;
  height: 27px;
}
@media (max-width: 1080px) {
  .ribbon-tabs button {
    padding-inline: 8px;
  }
  .ribbon-head .status-text {
    display: none;
  }
}
@media (max-width: 930px) {
  .ribbon-head {
    gap: 4px;
    padding-inline: 5px;
  }
  .ribbon-action .action-text {
    display: none;
  }
  .ribbon-action {
    padding: 0 6px;
  }
}
@media (max-width: 760px) {
  .ribbon-tabs {
    display: none;
  }
  .ribbon-select {
    display: block;
  }
}
.ribbon-context {
  flex: 1;
  min-width: 0;
  font: 500 12px var(--mono);
  color: #54574e;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: right;
}
.fold-ribbon {
  flex: none;
  padding: 2px 6px;
  border-radius: 5px;
  font-size: 21px;
  line-height: 1;
}
.ribbon-body {
  height: 69px;
  gap: 2px;
  padding: 1px 24px;
  width: max-content;
}
.ribbon-page {
  position: absolute;
  top: 34px;
  bottom: 1px;
  width: 23px;
  background: #eef2ec;
  color: #17665e;
  font-size: 22px;
}
.ribbon-page.prev {
  left: 0;
  box-shadow: 4px 0 7px #12292312;
}
.ribbon-page.next {
  right: 0;
  box-shadow: -4px 0 7px #12292312;
}
.ribbon-page:hover {
  background: #d3e6dc;
}
.ribbon-scroll {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  scroll-padding-inline: 24px;
}
.ribbon-body > hr {
  border: 0;
  border-left: 1px solid #d5d5cd;
  height: 43px;
  margin: 0 6px;
  flex: none;
}
.ribbon-body > select {
  border: 1px solid #bdc5bd;
  background: white;
  font-size: 13px;
  max-width: 170px;
  min-width: 102px;
  height: 34px;
  border-radius: 5px;
  padding: 0 6px;
  flex-shrink: 0;
}
@media print {
  .app-ribbon,
  .toggle-ribbon {
    display: none !important;
  }
  html:has(.app-ribbon) {
    --ribbon-height: 0px;
  }
}
</style>
