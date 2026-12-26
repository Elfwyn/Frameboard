<script setup lang="ts">
import Overlay from '@/ui/scene/Overlay.vue'
import LayerStack from '@/ui/scene/LayerStack.vue'
import SceneCells from './SceneCells.vue'
import SceneMenu from './SceneMenu.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { imageStyle } from '@/media/images/imageLook'
import { tr } from '@/app/i18n'
import { type Scene, number } from '@/project/model'
import { sceneImage } from '@/project/storage/images'
import { seconds } from '@/project/timeline/time'
import { inject } from 'vue'
import { AppContext } from '../useApp'

defineProps<{ s: Scene; i: number }>()
const {
  editor,
  chosen,
  selection,
  over,
  drag,
  board,
  activeShot,
  chosenId,
  stripContext,
  move,
  beginDrag,
  sceneMenu,
  showStrips,
  composition,
  stripLabel,
  stripDrag,
  stripColor,
  selectStrip,
  timing,
  changeStart,
  openEditor,
  annotated,
  scenes,
} = inject(AppContext)!
</script>
<template>
  <article
    :inert="!!editor"
    class="grid scene"
    @pointerdown.capture="chosenId = s.id"
    @focusin="chosenId = s.id"
    :data-index="i"
    @contextmenu.capture="stripContext"
    @touchstart.passive="stripContext"
    :id="'row-' + s.id"
    :class="{
      'ribbon-chosen': ribbonVisible && !editor && chosen === s,
      'strip-target': selection && i >= selection.start && i <= selection.end,
      editing: editor?.id === s.id,
      over: over === i && drag !== i,
      sounding: !!board.track && activeShot === i,
    }"
    @dragover.prevent="over = drag >= 0 ? i : -1"
    @drop.prevent="move(drag, i)"
  >
    <div
      class="counter"
      draggable="true"
      @dragstart="beginDrag(i, s.id, $event)"
      @dragend="drag = over = -1"
    >
      <button
        data-help="sceneMenu"
        class="num"
        :title="tr('sceneMenu')"
        :aria-label="tr('sceneMenu') + ' ' + number(i)"
        @click="sceneMenu(s.id, $event)"
      >
        {{ number(i) }}
      </button>
    </div>
    <div class="art" :class="{ 'has-strips': showStrips }">
      <div
        v-if="showStrips"
        data-help="spans"
        class="asset-strips"
        :style="{ width: composition.slots * 13 + 9 + 'px' }"
      >
        <button
          v-for="bar in composition.strips[i]"
          :key="bar.slot"
          class="asset-bar"
          :class="{ first: bar.first, final: bar.final, muted: bar.mark?.layer.hidden }"
          :data-slot="bar.slot"
          :aria-label="stripLabel(bar)"
          :title="stripLabel(bar) + (bar.mark?.layer.locked ? '' : ' · ' + tr('dragSpan'))"
          @pointerdown="stripDrag.begin(bar, i, $event)"
          @pointermove="stripDrag.move"
          @pointerup="stripDrag.finish"
          @lostpointercapture="stripDrag.cancel"
          @pointercancel="stripDrag.cancel"
          @click.capture="stripDrag.suppressClick"
          :style="{
            left: (100 * (bar.slot + 0.5)) / composition.slots + '%',
            width: 'min(13px,' + 100 / composition.slots + '%)',
            top: 'calc(' + bar.from * 100 + '% + ' + (bar.first ? 2 : -1) + 'px)',
            bottom: 'calc(' + (1 - bar.to) * 100 + '% + ' + (bar.final ? 2 : -1) + 'px)',
            '--bar': stripColor(bar.image),
          }"
          @click="selectStrip(bar, i)"
        />
      </div>
      <div class="frame-wrap">
        <label
          data-help="times"
          class="timestamp"
          :title="i === 0 ? tr('firstStart') : tr('otherStart')"
        >
          <input
            inputmode="decimal"
            :aria-label="tr('sceneStart') + ' ' + number(i)"
            :style="{ width: seconds(timing.shots[i].start).length + 0.3 + 'ch' }"
            :value="seconds(timing.shots[i].start)"
            @focus="($event.target as HTMLInputElement).select()"
            @change="changeStart(i, $event)"
            @keydown.enter="($event.target as HTMLInputElement).blur()"
          /><span>s</span>
        </label>
        <button class="frame" :aria-label="tr('editSketch') + ' ' + number(i)" @click="openEditor(s)">
          <img
            v-if="s.image"
            :src="sceneImage(s)"
            :style="imageStyle(s)"
            :alt="s.title"
            draggable="false"
          />
          <span v-else-if="!composition.frames[i].marks.length && editor?.id !== s.id" class="empty"
            ><q-icon name="o_add_photo_alternate" />{{ tr('draw') }}</span
          >
          <Overlay :marks="annotated ? s.marks : s.marks.filter((m) => m.type === 'pen')">
            <LayerStack :scene="composition.frames[i]" :scenes="scenes" />
          </Overlay>
          <span v-if="editor?.id === s.id" class="editing-stamp">
            <q-icon name="o_draw" />{{ tr('inProgress') }}
          </span>
          <span v-else class="hover-edit"><q-icon name="o_draw" /> {{ tr('edit') }}</span>
        </button>
      </div>
    </div>
    <SceneCells :s="s" :i="i" />
    <SceneMenu :s="s" :i="i" />
  </article>
</template>
