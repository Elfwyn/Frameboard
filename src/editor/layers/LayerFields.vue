<script setup lang="ts">
import ImageControls from '@/media/images/ImageControls.vue'
import CueFields from './CueFields.vue'
import { spanDuration } from '@/project/timeline/spans'
import { computed } from 'vue'
import { tr } from '@/app/i18n'
import { number, type Scene, type Concept } from '@/project/model'
import { framing, entrances, type Layer, type LayerMark } from '@/project/layers/effects'

const props = defineProps<{ mark: LayerMark; scene: Scene; scenes: Scene[]; gallery: Concept[] }>()
const emit = defineEmits<{
  patch: [value: Partial<Layer>]
  wand: []
  travel: []
  upload: []
  order: [delta: number]
  remove: []
}>()
const start = computed(() => props.scenes.findIndex((s) => s.id === props.scene.id))
const layer = computed(() => props.mark.layer)
/**
 * Switch between scene and gallery artwork.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function source(e: Event) {
  const value = (e.target as HTMLSelectElement).value
  emit(
    'patch',
    value.startsWith('image:')
      ? { image: value.slice(6), source: undefined }
      : { source: value.slice(6), image: undefined },
  )
}
</script>
<template>
  <div class="cue-fields layer-fields" :data-help-panel="mark.type === 'mask' ? 'mask' : 'windows'">
    <b>{{ tr(mark.type) }}</b>
    <label
      >{{ tr(mark.type === 'mask' && !layer.flip ? 'backdrop' : 'source') }}
      <select
        class="layer-source"
        :value="layer.image ? 'image:' + layer.image : 'scene:' + (layer.source || '')"
        @change="source"
      >
        <option value="scene:">{{ tr('paper') }}</option>
        <option
          v-if="layer.image && !gallery.some((item) => item.image === layer.image)"
          :value="'image:' + layer.image"
        >
          {{ tr('fileImage') }}
        </option>
        <optgroup :label="tr('scenes')">
          <template v-for="(s, i) in scenes">
            <option v-if="s.id !== scene.id || layer.source === s.id" :value="'scene:' + s.id">
              {{ number(i) }} · {{ s.title || tr('untitled') }}
            </option>
          </template>
        </optgroup>
        <optgroup v-if="gallery.length" :label="tr('gallery')">
          <option v-for="(item, i) in gallery" :value="'image:' + item.image">
            {{ number(i) }} · {{ item.title }}
          </option>
        </optgroup>
      </select>
    </label>
    <label v-if="mark.type !== 'mask'"
      >{{ tr('framing') }}
      <select
        class="layer-framing"
        :value="layer.framing || (mark.type === 'pip' ? 'centreCrop' : 'fullFrame')"
        @change="
          emit('patch', { framing: ($event.target as HTMLSelectElement).value as Layer['framing'] })
        "
      >
        <option
          v-for="opt in framing.filter((f) => mark.type !== 'pip' || f !== 'fullFrame')"
          :value="opt"
        >
          {{ tr(opt) }}
        </option>
      </select>
    </label>
    <button class="layer-action" @click="emit('upload')">
      <q-icon name="o_image" />{{ tr('fileImage') }} …
    </button>
    <button
      v-if="
        mark.type === 'mask' &&
        (layer.flip ? layer.image || scenes.some((s) => s.id === layer.source && s.image) : scene.image)
      "
      class="layer-action refine-mask"
      data-help="wand"
      @click="emit('wand')"
    >
      <q-icon name="auto_fix_high" />{{ tr('refineMask') }}
    </button>
    <q-checkbox
      v-if="mark.type !== 'pip'"
      dense
      :label="tr(mark.type === 'split' ? 'swapSides' : 'cutSource')"
      :model-value="!!layer.flip"
      @update:model-value="emit('patch', { flip: $event })"
    />
    <q-checkbox
      v-else
      dense
      :label="tr('ellipse')"
      :model-value="!!layer.round"
      @update:model-value="emit('patch', { round: $event })"
    />
    <q-checkbox
      v-if="layer.source && mark.type !== 'mask'"
      dense
      :label="tr('sourceCamera')"
      :model-value="!!layer.follow"
      @update:model-value="emit('patch', { follow: $event })"
    />
    <ImageControls :look="layer" @patch="emit('patch', $event)" />
    <q-separator />
    <label v-if="start >= 0">
      {{ tr('throughScene') }}
      <select
        class="layer-through"
        :value="layer.through || scene.id"
        @change="
          emit('patch', {
            through:
              ($event.target as HTMLSelectElement).value === scene.id
                ? undefined
                : ($event.target as HTMLSelectElement).value,
          })
        "
      >
        <option v-for="(row, k) in scenes.slice(start)" :key="row.id" :value="row.id">
          {{ number(k + start) }} · {{ row.title || tr('untitled') }}
        </option>
      </select>
    </label>
    <q-checkbox
      v-if="mark.type === 'pip'"
      dense
      :label="tr('sceneInset')"
      :model-value="!!layer.behind"
      @update:model-value="emit('patch', { behind: $event })"
    />
    <CueFields
      layer
      :cue="layer"
      :duration="spanDuration(scenes, scene, layer.through)"
      @patch="emit('patch', $event)"
    />
    <label
      >{{ tr('appearance') }}
      <select
        data-help="move"
        class="layer-entry"
        :value="layer.entry || 'instant'"
        @change="emit('patch', { entry: ($event.target as HTMLSelectElement).value as Layer['entry'] })"
      >
        <option v-for="opt in entrances" :value="opt">{{ tr(opt) }}</option>
      </select>
    </label>
    <button class="layer-action" data-help="move" @click="emit('travel')">
      <q-icon name="trending_flat" />{{ tr('drawTravel') }}
    </button>
    <button v-if="layer.travel" class="layer-action" @click="emit('patch', { travel: undefined })">
      {{ tr('clearTravel') }}
    </button>
    <q-separator />
    <button class="layer-action" @click="emit('order', 1)">
      <q-icon name="flip_to_front" />{{ tr('forward') }}
    </button>
    <button class="layer-action" @click="emit('order', -1)">
      <q-icon name="flip_to_back" />{{ tr('backward') }}
    </button>
    <button class="layer-action" @click="emit('patch', { hidden: !layer.hidden })">
      <q-icon :name="layer.hidden ? 'visibility' : 'visibility_off'" />{{
        tr(layer.hidden ? 'showLayer' : 'hideLayer')
      }}
    </button>
    <button class="layer-action text-primary" @click="emit('remove')">
      <q-icon name="o_delete" />{{ tr('deleteSelection') }}
    </button>
  </div>
</template>
<style scoped>
.layer-action {
  display: flex;
  align-items: center;
  text-align: left;
  gap: 8px;
  min-height: 24px;
}
.layer-action:hover {
  color: var(--red);
}
input {
  accent-color: #963944;
}
</style>
