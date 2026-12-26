<script setup lang="ts">
import SceneThumb from '@/ui/scene/SceneThumb.vue'
import { type Props, type Events } from './bindings'
import { number } from '@/project/model'
import { sceneImage } from '@/project/storage/images'
import { tr } from '@/app/i18n'
import { stamp, seconds } from '@/project/timeline/time'
import { useSceneRail } from './useSceneRail'

const emit = defineEmits<Events>()
const props = defineProps<Props>()
const view = useSceneRail({ emit, props })
const {
  hide,
  wheel,
  current,
  count,
  input,
  byNumber,
  resetNumber,
  hover,
  keyboard,
  tiles,
  first,
  tileHeight,
  peek,
  jump,
  last,
  scrub,
  begin,
  release,
  samples,
  capacity,
  enlarged,
  previewY,
  timing,
  list,
} = view
</script>
<template>
  <nav
    class="scene-rail"
    data-help="rail"
    :aria-label="tr('sceneRail')"
    @pointerleave="hide"
    @wheel="wheel"
  >
    <label class="rail-counter" :title="tr('jumpNumber')" @pointerenter="hide">
      <input
        ref="input"
        type="text"
        inputmode="numeric"
        :aria-label="tr('jumpNumber')"
        :value="number(current)"
        :style="{ width: Math.max(2, String(count).length) + 0.5 + 'ch' }"
        @focus="input?.select()"
        @keydown.enter.prevent="byNumber"
        @keydown.esc="input?.blur()"
        @blur="resetNumber"
      />
      <span>/ {{ count }}</span>
    </label>
    <div class="rail-body">
      <div
        ref="list"
        class="rail-tiles"
        tabindex="0"
        role="listbox"
        :aria-label="tr('scenes')"
        :aria-activedescendant="'rail-' + (hover < 0 ? current : hover)"
        @keydown="keyboard"
        @blur="hide"
      >
        <button
          v-for="(s, k) in tiles"
          :key="k"
          tabindex="-1"
          role="option"
          :id="'rail-' + (first + k)"
          :aria-selected="current === first + k"
          :aria-label="number(first + k) + ' ' + s.title"
          class="rail-tile"
          :class="{ pointed: first + k === hover }"
          :style="{ height: tileHeight + 'px' }"
          @pointerenter="peek(first + k)"
          @mousedown.prevent
          @focus="peek(first + k)"
          @click="jump(first + k)"
        >
          <SceneThumb :scene="s" :scenes="scenes" />
          <b>{{ number(first + k) }}</b>
        </button>
      </div>
      <div
        v-if="last"
        class="rail-map"
        :aria-label="tr('railMap')"
        role="presentation"
        @pointermove="scrub"
        @pointerenter="scrub"
        @pointerdown.prevent="begin"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
      >
        <span v-for="s of samples" :key="s.id">
          <img v-if="s.image" :src="sceneImage(s)" draggable="false" alt="" />
        </span>
        <i
          class="rail-window"
          :style="{ top: (100 * first) / count + '%', height: (100 * capacity) / count + '%' }"
        />
        <i class="rail-current" :style="{ top: (100 * (current + 0.5)) / count + '%' }" />
      </div>
    </div>
    <div v-if="enlarged" class="rail-peek" :style="{ '--at': previewY + 'px' }">
      <SceneThumb :scene="enlarged" :scenes="scenes" />
      <div class="peek-info">
        <b>{{ number(hover) }}</b>
        <strong>{{ enlarged.title || tr('untitled') }}</strong>
        <span>{{ stamp(timing.shots[hover].start) }} · {{ seconds(enlarged.duration) }} s</span>
      </div>
    </div>
  </nav>
</template>
<style scoped src="./rail.css"></style>
