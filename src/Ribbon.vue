<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { tr } from './i18n'
import { toggleRibbon } from './ribbon'
type Tab = Parameters<typeof tr>[0]
const props = defineProps<{ tabs: Tab[]; context?: string; selection?: object }>()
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
        <span class="ribbon-context" :title="context">{{ context }}</span>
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
  gap: 14px;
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
