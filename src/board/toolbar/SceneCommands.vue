<script setup lang="ts">
import Cmd from '@/ui/ribbon/RibbonButton.vue'
import StripMenu from '../scenes/StripMenu.vue'
import { tr, term } from '@/app/i18n'
import { images } from '@/project/storage/images'
import { number } from '@/project/model'
import { transitions } from '@/project/timeline/motion'
import { inject } from 'vue'
import { AppContext } from '../useApp'

defineProps<{ tab: string }>()
const {
  chosen,
  chooseRow,
  scenes,
  openEditor,
  play,
  chosenIndex,
  edit,
  add,
  move,
  remove,
  adjustImage,
  composition,
  resizeBar,
  selectStrip,
  collectScene,
  board,
  placeConcept,
} = inject(AppContext)!
</script>
<template>
  <select
    :value="chosen.id"
    :aria-label="tr('scene')"
    @change="chooseRow(($event.target as HTMLSelectElement).value)"
  >
    <option v-for="(s, i) in scenes" :key="s.id" :value="s.id">
      {{ number(i) }} · {{ s.title || tr('untitled') }}
    </option>
  </select>
  <Cmd icon="o_edit" :label="tr('editSketch')" @click="openEditor(chosen)" />
  <template v-if="tab === 'scene'">
    <Cmd icon="play_arrow" :label="tr('playFrom')" @click="play = chosenIndex" />
    <Cmd icon="o_gradient" :label="tr('transition')"
      ><q-list
        ><q-item
          v-for="t in transitions"
          :key="t"
          clickable
          v-close-popup
          @click="edit(chosen, 'transition', t)"
          >{{ term(t) }}<q-icon v-if="chosen.transition === t" name="done" /></q-item></q-list
    ></Cmd>
    <hr />
    <Cmd icon="vertical_align_top" :label="tr('insertBefore')" @click="add(chosenIndex)" />
    <Cmd icon="vertical_align_bottom" :label="tr('insertAfter')" @click="add(chosenIndex + 1)" />
    <Cmd icon="content_copy" :label="tr('duplicate')" @click="add(chosenIndex + 1, chosen)" />
    <Cmd
      icon="arrow_upward"
      :label="tr('up')"
      :disabled="chosenIndex === 0"
      @click="move(chosenIndex, chosenIndex - 1)"
    />
    <Cmd
      icon="arrow_downward"
      :label="tr('down')"
      :disabled="chosenIndex === scenes.length - 1"
      @click="move(chosenIndex, chosenIndex + 1)"
    />
    <Cmd icon="delete_outline" :label="tr('deleteScene')" @click="remove(chosen)" />
  </template>
  <template v-else>
    <Cmd
      icon="tune"
      :label="tr('adjustImage')"
      :disabled="!chosen.image"
      @click="adjustImage(chosenIndex)"
    />
    <Cmd icon="view_week" :label="tr('imageTracks')" :disabled="!composition.strips[chosenIndex].length">
      <q-list
        ><StripMenu
          :bars="composition.strips[chosenIndex]"
          :count="scenes.length"
          :scene-id="chosen.id"
          @resize="resizeBar"
          @edit="selectStrip($event, chosenIndex)"
      /></q-list>
    </Cmd>
    <Cmd icon="o_collections" :label="tr('collect')" @click="collectScene(chosen, chosenIndex)" />
    <Cmd icon="o_photo_library" :label="tr('useConcept')" :disabled="!board.gallery?.length">
      <q-list
        ><q-item
          v-for="c in board.gallery"
          :key="c.id"
          clickable
          v-close-popup
          @click="placeConcept(c, chosen)"
          ><img :src="images[c.image]" width="64" height="40" style="object-fit: contain" />{{
            c.title || tr('untitled')
          }}</q-item
        ></q-list
      >
    </Cmd>
  </template>
</template>
