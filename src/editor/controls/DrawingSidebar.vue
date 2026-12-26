<script setup lang="ts">
import LayerPanel from '../layers/LayerPanel.vue'
import { thumbnailUrl } from '@/project/storage/images'
import { tr } from '@/app/i18n'
import { credit } from '@/media/video/decode'
import { inject } from 'vue'
import { EditorContext } from '../useEditor'

const {
  galleryOpen,
  openGallery,
  thumbnails,
  layersOpen,
  toggleLayers,
  layers,
  composition,
  index,
  activeLayer,
  sharedSelection,
  contour,
  toggleContour,
  extract,
  draft,
  editScenes,
  choose,
  selectLayer,
  order,
  patch,
  changeImage,
  layerAction,
  latest,
  loading,
  sourceOptions,
  pickImage,
  startWand,
  sourceItem,
  montageTools,
  insertSource,
  beforeCrop,
  wand,
  galleryTab,
  sourceMenu,
  props,
} = inject(EditorContext)!
</script>
<template>
  <aside
    v-show="!beforeCrop && !wand"
    class="gallery-drawer"
    :aria-label="tr('gallery') + ' / ' + tr('layers')"
    @pointerleave="$event.pointerType === 'mouse' && (galleryOpen = false)"
    @focusout="
      !($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node | null) &&
      (galleryOpen = false)
    "
    @keydown.enter.stop
    @keydown.space.stop
  >
    <div class="edge-tabs">
      <button
        v-if="props.gallery.length"
        ref="galleryTab"
        class="edge-tab gallery-tab"
        :aria-expanded="galleryOpen"
        :title="tr('useConcept')"
        @pointerenter="$event.pointerType === 'mouse' && openGallery()"
        @click="
          galleryOpen && ($event as PointerEvent).pointerType !== 'mouse'
            ? (galleryOpen = false)
            : openGallery()
        "
        @wheel.prevent="thumbnails?.scrollBy(0, $event.deltaY * ($event.deltaMode ? 16 : 1))"
      >
        <q-icon name="o_photo_library" />{{ tr('gallery') }}
      </button>
      <button
        class="edge-tab layers-tab"
        :aria-expanded="layersOpen && !galleryOpen"
        @pointerenter="$event.pointerType === 'mouse' && (galleryOpen = false)"
        @click="toggleLayers"
      >
        <q-icon name="layers" />{{ tr('layers') }}
      </button>
    </div>
    <LayerPanel
      v-if="layersOpen"
      v-show="!galleryOpen"
      :layers="layers"
      :strips="composition.strips[index]"
      :active="activeLayer"
      :shared="sharedSelection"
      :contour="!!activeLayer && contour === activeLayer"
      @contour="toggleContour"
      @extract="extract"
      :scene="draft"
      :scenes="editScenes"
      :gallery="props.gallery"
      @close="layersOpen = false"
      @create="choose"
      @select="selectLayer"
      @order="order"
      @patch="patch"
      @adjust="changeImage"
      @action="layerAction"
    />
    <div v-show="galleryOpen" class="gallery-strip" ref="thumbnails">
      <button
        v-for="item in latest"
        :key="item.id"
        :aria-pressed="item.image === draft.image"
        :title="item.video ? credit(item.video) : item.title"
        :disabled="loading"
        @contextmenu.prevent="sourceOptions(item, $event)"
        @click="pickImage(item.image)"
      >
        <img :src="thumbnailUrl(item.image)" alt="" loading="lazy" draggable="false" />
        <span><q-icon v-if="item.video" name="movie" /> {{ item.title || tr('untitled') }}</span>
        <q-icon v-if="item.image === draft.image" class="selected" name="done" />
      </button>
    </div>
    <q-menu ref="sourceMenu" no-parent-event touch-position self="center start" no-refocus>
      <q-list class="source-actions">
        <q-item
          clickable
          v-close-popup
          data-source-tool="wand"
          data-help="wand"
          @click="startWand(sourceItem?.image)"
        >
          <q-icon name="auto_fix_high" />{{ tr('wand') }}</q-item
        >
        <q-item
          v-for="tool in montageTools"
          :key="tool.type"
          clickable
          v-close-popup
          :data-source-tool="tool.type"
          :data-help="tool.type === 'mask' ? 'mask' : 'windows'"
          @click="insertSource(tool.type)"
        >
          <q-icon
            :name="
              tool.type === 'mask'
                ? 'gesture'
                : tool.type === 'pip'
                  ? 'picture_in_picture_alt'
                  : 'vertical_split'
            "
          />
          {{ tool.type === 'mask' ? tr('traceSource') : tool.name }}
        </q-item>
      </q-list>
    </q-menu>
  </aside>
</template>

<style scoped src="./sidebar.css"></style>
