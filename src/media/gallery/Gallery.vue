<script setup lang="ts">
import VideoLibrary from '../video/VideoLibrary.vue'
import VideoScrubber from '../video/scrubber/VideoScrubber.vue'
import { type Props, type Events } from './bindings'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { images } from '@/project/storage/images'
import { number } from '@/project/model'
import { tr } from '@/app/i18n'
import { credit, desktop } from '../video/decode'
import { useGalleryBrowser } from './useGalleryBrowser'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useGalleryBrowser({ props, emit })
const {
  openVideo,
  videoInput,
  openFolder,
  browserFolder,
  library,
  clip,
  selected,
  search,
  picking,
  selectTitle,
  closeVideo,
  target,
  hovering,
  drop,
  load,
  input,
  chosen,
  chosenId,
  current,
  pick,
  pickFolder,
  open,
  index,
  step,
} = view
// The workspace ribbon shares the selection and file pickers with the gallery.
defineExpose({
  chosen,
  picking,
  pick,
  pickFolder,
  /**
   * Open the image file picker.
   * @returns Nothing.
   */
  addImages: () => input.value?.click(),
  /**
   * Select a gallery card.
   * @param id - Gallery identifier.
   * @returns Nothing.
   */
  select: (id: string) => {
    chosenId.value = id
  },
  /**
   * Open a gallery card in the lightbox.
   * @param id - Gallery identifier.
   * @returns Nothing.
   */
  enlarge: (id: string) => {
    current.value = id
  },
})
</script>
<template>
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
<style scoped src="./gallery.css"></style>
