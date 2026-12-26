<script setup lang="ts">
import StripMenu from '../scenes/StripMenu.vue'
import { tr, term } from '@/app/i18n'
import { type QMenu } from 'quasar'
import { type Scene } from '@/project/model'
import { images } from '@/project/storage/images'
import { transitions } from '@/project/timeline/motion'
import { inject } from 'vue'
import { AppContext } from '../useApp'

defineProps<{ s: Scene; i: number }>()
const {
  menus,
  openEditor,
  adjustImage,
  composition,
  scenes,
  contextSlot,
  resizeBar,
  selectStrip,
  collectScene,
  board,
  placeConcept,
  play,
  edit,
  add,
  move,
  remove,
} = inject(AppContext)!
</script>
<template>
  <q-menu
    context-menu
    touch-position
    self="center start"
    :ref="
      (el) => {
        if (el) menus.set(s.id, el as QMenu)
        else menus.delete(s.id)
      }
    "
  >
    <q-list class="scene-commands">
      <q-item clickable v-close-popup @click="openEditor(s)"
        ><q-icon name="o_edit" />{{ tr('editSketch') }}</q-item
      >
      <q-item
        v-if="s.image"
        data-help="look"
        class="adjust-image"
        clickable
        v-close-popup
        @click="adjustImage(i)"
        ><q-icon name="tune" />{{ tr('adjustImage') }}</q-item
      >
      <StripMenu
        :bars="composition.strips[i]"
        :count="scenes.length"
        :slot="contextSlot"
        :scene-id="s.id"
        @resize="resizeBar"
        @edit="selectStrip($event, i)"
      />
      <q-item clickable v-close-popup @click="collectScene(s, i)"
        ><q-icon name="o_collections" />{{ tr('collect') }}</q-item
      >
      <q-item v-if="board.gallery?.length" clickable
        ><q-icon name="o_photo_library" />{{ tr('useConcept') }}<q-space /><q-icon
          name="chevron_right"
        />
        <q-menu anchor="top end" self="top start"
          ><q-list>
            <q-item
              v-for="c in board.gallery"
              :key="c.id"
              clickable
              v-close-popup="2"
              @click="placeConcept(c, s)"
            >
              <img :src="images[c.image]" width="64" height="40" style="object-fit: contain" />{{
                c.title || tr('untitled')
              }}
            </q-item>
          </q-list></q-menu
        >
      </q-item>
      <q-item clickable v-close-popup @click="play = i"
        ><q-icon name="play_arrow" />{{ tr('playFrom') }}</q-item
      >
      <q-item clickable
        ><q-icon name="o_gradient" />{{ tr('transition') }}<q-space /><q-icon name="chevron_right" />
        <q-menu anchor="top end" self="top start"
          ><q-list>
            <q-item
              v-for="t in transitions"
              clickable
              v-close-popup="2"
              @click="edit(s, 'transition', t)"
              >{{ term(t) }}<q-icon v-if="s.transition === t" name="done"
            /></q-item> </q-list
        ></q-menu>
      </q-item>
      <q-item clickable v-close-popup @click="add(i)"
        ><q-icon name="vertical_align_top" />{{ tr('insertBefore') }}</q-item
      >
      <q-item clickable v-close-popup @click="add(i + 1)"
        ><q-icon name="add" />{{ tr('insertAfter') }}</q-item
      >
      <q-item clickable v-close-popup @click="add(i + 1, s)"
        ><q-icon name="content_copy" />{{ tr('duplicate') }}</q-item
      >
      <q-item clickable v-close-popup :disable="i === 0" @click="move(i, i - 1)"
        ><q-icon name="arrow_upward" />{{ tr('up') }}</q-item
      >
      <q-item clickable v-close-popup :disable="i === scenes.length - 1" @click="move(i, i + 1)"
        ><q-icon name="arrow_downward" />{{ tr('down') }}</q-item
      >
      <q-item clickable v-close-popup class="text-primary" @click="remove(s)"
        ><q-icon name="o_delete" />{{ tr('deleteScene') }}</q-item
      >
    </q-list>
  </q-menu>
</template>
