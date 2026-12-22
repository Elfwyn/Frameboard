<script setup lang="ts">
import Ribbon from './Ribbon.vue'
import Cmd from './RibbonButton.vue'
import { ribbonVisible } from './ribbon'

import { computed, ref, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { images, number, type Concept, type Scene } from './model'
import { tr, errorText } from './i18n'
import { useQuasar } from 'quasar'
import VideoLibrary from './VideoLibrary.vue'
import {
  chooseFolder,
  chooseTitle,
  closeFolder,
  type Library,
  type Title,
  chooseClip,
  closeClip,
  credit,
  desktop,
  type Clip,
} from './video'
import VideoScrubber from './VideoScrubber.vue'
const props = defineProps<{ items: Concept[]; scenes: Scene[]; busy: boolean }>()
const emit = defineEmits<{
  board: []
  import: [files: File[]]
  video: [opened: boolean]
  grab: [items: Concept[]]
  remove: [item: Concept]
  rename: [item: Concept, title: string]
  place: [item: Concept, scene?: Scene]
}>()
const input = ref<HTMLInputElement>()
const videoInput = ref<HTMLInputElement>()
const clip = ref<Clip>()
const browserFolder = ref<HTMLInputElement>()
const library = shallowRef<Library>()
const selected = ref('')
const search = ref('')
function pickFolder() {
  if (props.busy || picking.value) return
  target.value = undefined
  if (desktop) void openFolder()
  else browserFolder.value?.click()
}
async function openFolder(files?: FileList | null) {
  if (!desktop && !files?.length) return
  picking.value = true
  emit('video', true)
  try {
    library.value = await chooseFolder(files ?? undefined)
    selected.value = ''
    search.value = ''
    if (library.value?.titles.length === 1) await selectTitle(library.value.titles[0])
  } catch (e) {
    $q.notify({ type: 'negative', message: errorText(e) })
  } finally {
    if (browserFolder.value) browserFolder.value.value = ''
    picking.value = false
    if (!library.value) emit('video', false)
  }
}
async function selectTitle(title: Title) {
  if (!library.value) return
  picking.value = true
  try {
    clip.value = await chooseTitle(library.value, title)
    selected.value = title.relative
  } catch (e) {
    $q.notify({ type: 'negative', message: errorText(e) })
  } finally {
    picking.value = false
  }
}
const picking = ref(false)
const target = ref<Concept['video']>()
const $q = useQuasar()
function pick(item?: Concept) {
  if (props.busy || picking.value || clip.value) return
  target.value = item?.video
  if (desktop) void openVideo()
  else videoInput.value?.click()
}
async function openVideo(file?: File) {
  if (!desktop && !file) return
  if (videoInput.value) videoInput.value.value = ''
  picking.value = true
  emit('video', true)
  try {
    const source = await chooseClip(file)
    if (!source) return
    if (target.value && (source.file !== target.value.file || source.bytes !== target.value.bytes)) {
      await closeClip(source.token)
      throw Error(tr('wrongClip', { name: target.value.file }))
    }
    clip.value = source
  } catch (e) {
    $q.notify({ type: 'negative', message: errorText(e) })
  } finally {
    picking.value = false
    if (!clip.value) emit('video', false)
  }
}
function closeVideo() {
  clip.value = undefined
  if (library.value) closeFolder(library.value)
  library.value = undefined
  emit('video', false)
}
const chosenId = ref('')
const chosen = computed(() => props.items.find((c) => c.id === chosenId.value) ?? props.items[0])
const current = ref('')
const index = computed(() => props.items.findIndex((c) => c.id === current.value))
const open = computed(() => props.items[index.value])
const hovering = ref(false)
function load(files?: FileList | null) {
  if (files?.length && !props.busy) emit('import', Array.from(files))
  if (input.value) input.value.value = ''
}
function drop(e: DragEvent) {
  hovering.value = false
  load(e.dataTransfer?.files)
}
function paste(e: ClipboardEvent) {
  if (e.clipboardData?.files.length && !open.value && !clip.value && !library.value)
    load(e.clipboardData.files)
}
function step(n: number) {
  current.value = props.items[(index.value + n + props.items.length) % props.items.length].id
}
function key(e: KeyboardEvent) {
  if (!open.value) return
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
}
watch(open, (item) => {
  if (!item) current.value = ''
})
onMounted(() => {
  window.addEventListener('keydown', key)
  window.addEventListener('paste', paste)
})
onUnmounted(() => {
  if (library.value) closeFolder(library.value)
  window.removeEventListener('keydown', key)
  window.removeEventListener('paste', paste)
})
</script>
<template>
  <Ribbon v-if="ribbonVisible" :tabs="['gallery', 'picture']" :context="chosen?.title" v-slot="{ tab }">
    <Cmd icon="arrow_back" :label="tr('board')" @click="emit('board')" />
    <template v-if="tab === 'gallery'">
      <Cmd
        icon="add_photo_alternate"
        :label="tr('addConcept')"
        :disabled="busy"
        @click="input?.click()"
      />
      <Cmd icon="movie" :label="tr('importVideo')" :disabled="busy || picking" @click="pick()" />
      <Cmd icon="folder_open" :label="tr('folder')" :disabled="busy || picking" @click="pickFolder" />
    </template>
    <template v-if="chosen">
      <hr />
      <select
        :value="chosen.id"
        :aria-label="tr('picture')"
        @change="chosenId = ($event.target as HTMLSelectElement).value"
      >
        <option v-for="(c, i) in items" :value="c.id" :key="c.id">
          {{ number(i) }} · {{ c.title }}
        </option>
      </select>
      <Cmd icon="zoom_in" :label="tr('preview')" @click="current = chosen.id" />
      <Cmd icon="add" :label="tr('placeConcept')" @click="emit('place', chosen)" />
      <Cmd icon="o_movie" :label="tr('replaceConcept')" :disabled="!scenes.length"
        ><q-list
          ><q-item
            v-for="(s, n) in scenes"
            :key="s.id"
            clickable
            v-close-popup
            @click="emit('place', chosen, s)"
            >{{ number(n) }} · {{ s.title || tr('untitled') }}</q-item
          ></q-list
        ></Cmd
      >
      <Cmd v-if="chosen.video" icon="movie" :label="tr('findVideoFrame')" @click="pick(chosen)" />
      <Cmd icon="delete_outline" :label="tr('removeConcept')" @click="emit('remove', chosen)" />
    </template>
  </Ribbon>
  <input
    v-if="!desktop"
    ref="videoInput"
    hidden
    type="file"
    accept="video/*,.mkv,.mts,.m2ts,.mxf,.ts"
    @change="openVideo(videoInput?.files?.[0])"
  />
  <input
    v-if="!desktop"
    ref="browserFolder"
    type="file"
    hidden
    webkitdirectory
    multiple
    @change="openFolder(browserFolder?.files)"
  />
  <VideoLibrary
    v-if="library && !clip"
    :titles="library.titles"
    :selected="selected"
    v-model="search"
    :busy="picking"
    @select="selectTitle"
    @close="closeVideo"
  />
  <VideoScrubber
    :can-browse="!!library && library.titles.length > 1"
    @browse="clip = undefined"
    v-if="clip"
    :clip="clip"
    :items="items"
    :target="target ? target.frame - 1 : undefined"
    @grab="emit('grab', [$event])"
    @close="closeVideo"
  />
  <section
    class="gallery"
    :class="{ hovering }"
    @dragover.prevent="hovering = true"
    @dragleave.self="hovering = false"
    @drop.prevent.stop="drop"
  >
    <input
      type="file"
      ref="input"
      hidden
      multiple
      accept="image/png,image/jpeg,image/webp"
      @change="load(input?.files)"
    />
    <article
      v-for="(item, i) in items"
      :key="item.id"
      class="concept"
      :class="{ 'chosen-concept': ribbonVisible && item === chosen }"
      @focusin="chosenId = item.id"
      @pointerdown="chosenId = item.id"
    >
      <button
        v-if="ribbonVisible"
        class="choose-concept"
        :title="tr('select')"
        :aria-pressed="item === chosen"
        @click="chosenId = item.id"
      >
        <q-icon :name="item === chosen ? 'check_circle' : 'radio_button_unchecked'" />
      </button>
      <button class="sheet-image" @click="current = item.id">
        <span
          v-if="item.video"
          class="video-badge"
          data-help="mark"
          :title="credit(item.video)"
          :aria-label="credit(item.video)"
          role="img"
          ><q-icon name="movie" size="19px"
        /></span>
        <img
          :src="images[item.image]"
          :alt="item.title || tr('picture')"
          loading="lazy"
          draggable="false"
        />
      </button>
      <div class="caption">
        <span>{{ number(i) }}</span>
        <input
          :value="item.title"
          :aria-label="tr('conceptTitle')"
          :placeholder="tr('untitled')"
          @input="emit('rename', item, ($event.target as HTMLInputElement).value)"
          @keydown.enter="!$event.isComposing && ($event.target as HTMLInputElement).blur()"
        />
      </div>
      <q-menu context-menu touch-position self="center start">
        <q-list>
          <q-item clickable v-close-popup @click="emit('place', item)"
            ><q-icon name="add" />{{ tr('placeConcept') }}</q-item
          >
          <q-item clickable
            ><q-icon name="o_movie" />{{ tr('replaceConcept') }}<q-space /><q-icon
              name="chevron_right"
            />
            <q-menu anchor="top end" self="top start"
              ><q-list>
                <q-item
                  v-for="(s, n) in scenes"
                  :key="s.id"
                  clickable
                  v-close-popup="2"
                  @click="emit('place', item, s)"
                >
                  {{ number(n) }} · {{ s.title || tr('untitled') }}
                </q-item>
              </q-list></q-menu
            >
          </q-item>
          <q-item v-if="item.video" clickable v-close-popup @click="pick(item)"
            ><q-icon name="movie" />{{ tr('findVideoFrame') }}</q-item
          >
          <q-separator />
          <q-item clickable v-close-popup class="text-primary" @click="emit('remove', item)"
            ><q-icon name="o_delete" />{{ tr('removeConcept') }}</q-item
          >
        </q-list>
      </q-menu>
    </article>
    <div class="add-concept">
      <button class="image-add" :disabled="busy" @click="input?.click()">
        <q-icon name="o_add_photo_alternate" />{{ busy ? tr('loadingImage') : tr('addConcept')
        }}<small v-if="!busy">{{ tr('dropConcept') }}</small>
      </button>
      <div class="video-actions" data-help="import">
        <button class="video-add" :disabled="busy || picking" @click="pick()">
          <q-icon name="movie" />{{ picking ? tr('loading') : tr('importVideo') }}</button
        ><button
          class="folder-add"
          :disabled="busy || picking"
          :title="tr('chooseFolder')"
          :aria-label="tr('chooseFolder')"
          @click="pickFolder"
        >
          <q-icon name="folder_open" /><span>{{ tr('folder') }}</span>
        </button>
      </div>
    </div>
    <q-dialog :model-value="!!open" maximized @hide="current = ''">
      <div v-if="open" class="lightbox" @click="current = ''">
        <div class="lightbox-title">
          {{ number(index) }} / {{ number(items.length) }} &nbsp; {{ open.title }}
          <q-btn round flat icon="close" :aria-label="tr('close')" @click="current = ''" />
        </div>
        <div v-if="open.video" class="video-credit" :title="credit(open.video)" @click.stop>
          <q-icon name="movie" size="19px" /> {{ credit(open.video) }}
        </div>
        <img :src="images[open.image]" :alt="open.title" />
        <template v-if="items.length > 1">
          <q-btn
            class="prev"
            round
            flat
            icon="chevron_left"
            :aria-label="tr('previous')"
            @click.stop="step(-1)"
          />
          <q-btn
            class="next"
            round
            flat
            icon="chevron_right"
            :aria-label="tr('next')"
            @click.stop="step(1)"
          />
        </template>
      </div>
    </q-dialog>
  </section>
</template>
<style scoped>
.concept {
  position: relative;
}
.chosen-concept {
  outline: 2px solid #17665e;
  outline-offset: 2px;
}
.choose-concept {
  position: absolute;
  top: 7px;
  left: 8px;
  z-index: 1;
  line-height: 1;
  font-size: 23px;
  background: white;
  border-radius: 50%;
  color: #17665e;
}

.gallery {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(9px, 1.8vw, 28px);
  align-content: start;
  min-height: 60dvh;
  border-top: 1.5px solid var(--rule);
  padding: 24px 0;
}
.gallery.hovering {
  outline: 2px dashed var(--red);
  outline-offset: 6px;
}
.sheet-image,
.add-concept {
  width: 100%;
  aspect-ratio: 4/3;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.sheet-image {
  border: 1px solid #625f59;
  background: #fbfaf4;
  cursor: zoom-in;
  box-shadow: 1px 3px 4px #392a1417;
}
.sheet-image:hover {
  outline: 1px solid #292b35;
  box-shadow: 1px 5px 10px #392a1429;
}
.sheet-image img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: contain;
  inset: 0;
}
.caption {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 7px;
  font: 18px var(--hand);
}
.caption span {
  font-size: 16px;
  color: var(--red);
  border: 1px solid;
  transform: rotate(-6deg);
  border-radius: 49%;
  min-width: 30px;
  text-align: center;
}
.caption input {
  width: 100%;
  min-width: 0;
  background: none;
  border: 0;
  border-bottom: 1px solid #625f592f;
}
.add-concept {
  flex-direction: column;
  font: 18px var(--hand);
  border: 1px dashed #797268;
  color: #585652;
}
.add-concept button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  gap: 6px;
}
.image-add {
  flex: 2;
  flex-direction: column;
}
.video-actions {
  display: flex;
  width: 100%;
  flex: 1;
  border-top: 1px dashed #797268;
}
.add-concept .folder-add {
  width: auto;
  border-left: 1px dashed #797268;
  padding: 0 10px;
}
.add-concept .folder-add .q-icon {
  font-size: 22px;
}
@media (max-width: 1260px) {
  .folder-add span {
    display: none;
  }
}
@media (max-width: 850px) {
  .add-concept .video-add .q-icon {
    display: none;
  }
  .add-concept .folder-add {
    padding: 0 6px;
  }
}
.video-badge {
  position: absolute;
  z-index: 1;
  left: 8px;
  top: 8px;
  background: #202220e6;
  color: #fffcf0;
  box-shadow: 0 1px 3px #0003;
  display: flex;
  padding: 5px 7px;
  border-radius: 3px;
}
.video-credit {
  position: absolute;
  bottom: 15px;
  left: 4%;
  right: 4%;
  text-align: center;
  font: 13px var(--mono);
  user-select: text;
  max-height: 43px;
  overflow: auto;
  overflow-wrap: anywhere;
}
.add-concept .q-icon {
  font-size: 32px;
}
.add-concept .video-add .q-icon {
  font-size: 21px;
}
.add-concept small {
  font: 11px var(--mono);
  max-width: 90%;
}
.add-concept button:hover {
  background: #f1eada82;
}
.lightbox {
  color: white;
  background: #181918f5;
  display: grid;
  place-items: center;
  cursor: zoom-out;
  position: relative;
}
.lightbox img {
  width: calc(100vw - 120px);
  height: calc(100dvh - 112px);
  object-fit: contain;
}
.lightbox-title {
  position: absolute;
  top: 12px;
  left: 24px;
  right: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font: 18px var(--hand);
}
.lightbox .q-btn {
  color: white;
}
.prev,
.next {
  position: absolute;
  top: 50%;
}
.prev {
  left: 14px;
}
.next {
  right: 14px;
}
@media (max-width: 850px) {
  .add-concept small {
    display: none;
  }
  .caption {
    font-size: 15px;
    gap: 4px;
  }
  .caption span {
    font-size: 12px;
    min-width: 22px;
  }
  .add-concept {
    font-size: 14px;
  }
}
</style>
