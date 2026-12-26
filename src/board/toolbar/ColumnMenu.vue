<script setup lang="ts">
import { tr } from '@/app/i18n'
import { columns, defaults, type Column } from '@/project/columns'

const shown = defineModel<Column[]>({ required: true })
defineProps<{ current?: Column }>()
</script>
<template>
  <div data-help-panel="notes" class="columns-menu column no-wrap">
    <q-item
      v-if="current && shown.includes(current)"
      clickable
      v-close-popup
      @click="shown = shown.filter((key) => key !== current)"
    >
      <q-icon name="o_visibility_off" />{{ tr('hideColumn', { name: tr(current) }) }}
    </q-item>
    <q-separator v-if="current && shown.includes(current)" />
    <b>{{ tr('visibleColumns') }}</b>
    <q-checkbox v-for="key in columns" :key="key" :label="tr(key)" :val="key" dense v-model="shown" />
    <q-separator />
    <q-btn flat no-caps :label="tr('allColumns')" @click="shown = [...columns]" />
    <q-btn flat no-caps :label="tr('reset')" @click="shown = [...defaults]" />
  </div>
</template>
