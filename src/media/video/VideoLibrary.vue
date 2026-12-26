<script setup lang="ts">
import { computed } from 'vue'
import { tr } from '@/app/i18n'
import { type Title } from './library'

const props = defineProps<{ titles: Title[]; busy: boolean; selected?: string }>()
const emit = defineEmits<{ select: [title: Title]; close: [] }>()
const query = defineModel<string>({ required: true })
const matches = computed(() => {
  const words = query.value.trim().toLocaleLowerCase().split(/\s+/)
  return props.titles.filter((t) => {
    const text = t.relative.toLocaleLowerCase()
    return words.every((w) => text.includes(w))
  })
})
/**
 * Open the first matching video title.
 * @returns Nothing.
 */
function first() {
  if (matches.value.length && !props.busy) emit('select', matches.value[0])
}
</script>
<template>
  <q-dialog :model-value="true" :persistent="busy" @hide="emit('close')">
    <div class="video-library" data-help-screen="import">
      <div class="library-head">
        <q-icon name="folder_open" size="24px" /><strong>{{ tr('folderVideos') }}</strong
        ><span>{{ matches.length }} / {{ titles.length }}</span
        ><q-space /><q-btn
          round
          flat
          icon="close"
          :disable="busy"
          :aria-label="tr('close')"
          @click="emit('close')"
        />
      </div>
      <label
        ><q-icon name="search" size="20px" /><input
          autofocus
          type="search"
          v-model="query"
          :placeholder="tr('searchTitle')"
          :aria-label="tr('searchTitle')"
          @keydown.enter.prevent="first"
      /></label>
      <div v-if="busy" class="wait">{{ tr('loading') }}</div>
      <div v-else-if="!matches.length" class="wait">{{ tr('noMatches') }}</div>
      <q-virtual-scroll v-else class="title-list" :items="matches" :virtual-scroll-item-size="58">
        <template #default="{ item }">
          <button
            class="library-title"
            :class="{ selected: item.relative === selected }"
            :title="item.relative"
            :key="item.index"
            @click="emit('select', item)"
          >
            <q-icon :name="item.relative === selected ? 'check' : 'movie'" size="21px" />
            <div>
              <b>{{ item.file }}</b><small v-if="item.relative !== item.file">{{
                item.relative.slice(0, -item.file.length - 1)
              }}</small>
            </div>
            <q-icon name="chevron_right" size="18px" />
          </button>
        </template>
      </q-virtual-scroll>
    </div>
  </q-dialog>
</template>
<style scoped>
.video-library {
  width: min(760px, 92vw);
  max-width: 92vw;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--paper) url(/grain.svg);
  color: var(--pen);
  padding: 16px 24px 20px;
}
.library-head,
label,
.library-title {
  display: flex;
  align-items: center;
  gap: 12px;
}
.library-head strong {
  font: 700 22px var(--hand);
}
.library-head span,
small {
  font: 12px var(--mono);
  color: #69685f;
}
label {
  border-bottom: 1px solid var(--rule);
  padding: 10px 0;
  margin: 6px 0;
}
input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
}
label:focus-within {
  border-color: var(--red);
}
.title-list {
  max-height: 58vh;
  overflow-y: auto;
}
.library-title {
  width: 100%;
  height: 58px;
  padding: 4px 10px;
  text-align: left;
  border-bottom: 1px dashed #504d4736;
}
.library-title div {
  min-width: 0;
  flex: 1;
}
.library-title b,
small {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.library-title b {
  font-weight: 550;
}
.library-title.selected {
  color: var(--red);
}
.library-title:hover {
  background: #433c240c;
}
.wait {
  text-align: center;
  padding: 36px 0;
}
</style>
