<script setup lang="ts">
import LayerFields from '@/editor/layers/LayerFields.vue'
import { tr } from '@/app/i18n'
import { number } from '@/project/model'
import { inject } from 'vue'
import { EditorContext } from '@/editor/useEditor'

const {
  selectedLevel,
  orderActions,
  order,
  toggleSelection,
  selectOnly,
  activeLayer,
  draft,
  patch,
  layerAction,
  mark,
  editText,
  tools,
  choose,
  montageTools,
  startWand,
  layers,
  props,
} = inject(EditorContext)!
</script>
<template>
  <template v-if="selectedLevel && orderActions.length">
    <q-item
      v-for="action in orderActions"
      :key="action.label"
      :data-order="action.label"
      clickable
      :disable="!action.delta"
      @click="order(selectedLevel, action.delta)"
    >
      <q-icon :name="action.icon" />{{ tr(action.label) }}
    </q-item>
    <q-separator />
  </template>
  <q-item clickable @click="toggleSelection">
    <q-icon name="near_me" />{{ selectOnly ? tr('endSelect') : tr('select') }} <q-space /><small
      >V</small
    >
  </q-item>
  <q-item v-for="l in activeLayer ? [activeLayer] : []" clickable class="selected-layer">
    <q-icon name="layers" />{{ tr(l.type) }} · {{ tr('properties') }}<q-space /><q-icon
      name="chevron_right"
    />
    <q-menu anchor="top end" self="top start">
      <LayerFields
        :mark="l"
        :scene="draft"
        :scenes="props.scenes"
        :gallery="props.gallery"
        @patch="patch(l, $event)"
        @order="order(l, $event)"
        @remove="layerAction(l, 'delete')"
        @travel="layerAction(l, 'travel')"
        @wand="layerAction(l, 'wand')"
        @upload="layerAction(l, 'upload')"
      />
    </q-menu>
  </q-item>
  <q-item v-if="mark?.type === 'text'" clickable @click="editText(false)"
    ><q-icon name="edit" />{{ tr('editText') }}</q-item
  >
  <q-item clickable @click="editText(true)"><q-icon name="title" />{{ tr('addText') }}</q-item>
  <q-item clickable data-help="camera"
    ><q-icon name="o_draw" />{{ tr('drawDirection') }}<q-space /><q-icon name="chevron_right" />
    <q-menu anchor="top end" self="top start">
      <q-list data-help-panel="camera">
        <q-item
          v-for="t in tools.filter((tool) => !!tool.shortcut)"
          :key="t.type"
          clickable
          v-close-popup="2"
          @click="choose(t.type)"
        >
          <q-icon
            :style="{ color: t.color }"
            :name="
              t.type === 'pen'
                ? 'edit'
                : t.type === 'arrow'
                  ? 'trending_flat'
                  : t.type === 'note'
                    ? 'north_east'
                    : t.type === 'start'
                      ? 'zoom_out'
                      : 'zoom_in'
            "
          />
          {{ t.name }}<q-space /><small>{{ t.shortcut }}</small>
        </q-item>
        <q-item clickable v-close-popup="2" @click="choose()"
          ><q-icon name="near_me" />{{ tr('automatic') }}</q-item
        >
      </q-list>
    </q-menu>
  </q-item>
  <q-item clickable class="montage-menu" data-help="layers">
    <q-icon name="layers" />{{ tr('montage') }}<q-space /><q-icon name="chevron_right" />
    <q-menu anchor="top end" self="top start"
      ><q-list data-help-panel="layers">
        <q-item
          v-for="t in montageTools"
          clickable
          v-close-popup="2"
          :data-tool="t.type"
          :data-help="t.type === 'mask' ? 'mask' : 'windows'"
          @click="choose(t.type)"
        >
          <q-icon
            :name="
              t.type === 'split'
                ? 'vertical_split'
                : t.type === 'pip'
                  ? 'picture_in_picture_alt'
                  : 'gesture'
            "
          />{{ t.name }}
        </q-item>
        <q-item
          v-if="draft.image"
          clickable
          v-close-popup="2"
          data-tool="wand"
          data-help="wand"
          @click="startWand()"
          ><q-icon name="auto_fix_high" />{{ tr('wand') }}</q-item
        >
        <q-separator v-if="layers.length" />
        <q-item v-for="(l, k) in layers" :disable="l.layer.locked" clickable class="layer-row">
          <q-icon :name="l.layer.hidden ? 'visibility_off' : 'layers'" />{{ number(k) }} ·
          {{ l.layer.name || tr(l.type) }}<q-space /><q-icon name="chevron_right" />
          <q-menu anchor="top end" self="top start">
            <LayerFields
              :mark="l"
              :scene="draft"
              :scenes="props.scenes"
              :gallery="props.gallery"
              @patch="patch(l, $event)"
              @order="order(l, $event)"
              @remove="layerAction(l, 'delete')"
              @travel="layerAction(l, 'travel')"
              @wand="layerAction(l, 'wand')"
              @upload="layerAction(l, 'upload')"
            />
          </q-menu>
        </q-item> </q-list
    ></q-menu>
  </q-item>
</template>

<style scoped>
small {
  color: #797b84;
}
</style>
