<script setup lang="ts">
import { computed } from 'vue'
import { tr } from '@/app/i18n'
import { type Strip } from '@/project/timeline/spans'
import { images } from '@/project/storage/images'

const props = defineProps<{ bars: Strip[]; slot?: number; count: number; sceneId: string }>()
defineEmits<{ resize: [bar: Strip, start: number, end: number]; edit: [bar: Strip] }>()
const selected = computed(
  () =>
    props.bars.find((bar) => bar.slot === props.slot) ??
    props.bars.find((bar) => !bar.mark || bar.mark.layer.source === props.sceneId) ??
    props.bars[0],
)
const others = computed(() => props.bars.filter((bar) => bar !== selected.value))
</script>
<template>
  <template v-if="selected">
    <q-item
      data-help="spans"
      v-if="!selected.mark?.layer.locked"
      clickable
      v-close-popup
      :disable="selected.owner === 0"
      class="extend-prev"
      @click="$emit('resize', selected, selected.owner - 1, selected.last)"
    >
      <q-icon name="vertical_align_top" />{{ tr('extendPrev') }}
    </q-item>
    <q-item
      data-help="spans"
      v-if="!selected.mark?.layer.locked"
      clickable
      v-close-popup
      :disable="selected.last === count - 1"
      class="extend-next"
      @click="$emit('resize', selected, selected.owner, selected.last + 1)"
    >
      <q-icon name="vertical_align_bottom" />{{ tr('extendNext') }}
    </q-item>
    <q-item
      data-help="spans"
      clickable
      v-close-popup
      class="edit-strip"
      @click="$emit('edit', selected)"
    >
      <q-icon name="picture_in_picture_alt" />{{ tr(selected.mark ? 'editSpan' : 'newInset') }}
    </q-item>
    <q-item v-for="bar of others" :key="bar.slot" clickable>
      <img
        v-if="bar.image"
        :src="images[bar.image]"
        width="48"
        height="27"
        style="object-fit: contain"
        alt=""
      />
      {{ bar.mark?.layer.name || tr(bar.mark?.type ?? 'picture') }}<q-space /><q-icon
        name="chevron_right"
      />
      <q-menu anchor="top end" self="top start"
        ><q-list>
          <q-item
            data-help="spans"
            v-if="!bar.mark?.layer.locked"
            clickable
            v-close-popup="2"
            :disable="bar.owner === 0"
            @click="$emit('resize', bar, bar.owner - 1, bar.last)"
          >
            <q-icon name="vertical_align_top" />{{ tr('extendPrev') }}</q-item
          >
          <q-item
            data-help="spans"
            v-if="!bar.mark?.layer.locked"
            clickable
            v-close-popup="2"
            :disable="bar.last === count - 1"
            @click="$emit('resize', bar, bar.owner, bar.last + 1)"
          >
            <q-icon name="vertical_align_bottom" />{{ tr('extendNext') }}</q-item
          >
          <q-item data-help="spans" clickable v-close-popup="2" @click="$emit('edit', bar)"
            ><q-icon name="picture_in_picture_alt" />{{ tr(bar.mark ? 'editSpan' : 'newInset') }}</q-item
          >
        </q-list></q-menu
      >
    </q-item>
  </template>
</template>
