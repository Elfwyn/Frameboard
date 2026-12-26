<script setup lang="ts">
import { tr } from '@/app/i18n'
import { ribbonVisible, toggleRibbon } from './visibility'
</script>
<template>
  <q-btn
    v-if="!ribbonVisible"
    class="toggle-ribbon"
    round
    flat
    dense
    icon="view_compact"
    :aria-label="tr('showRibbon')"
    :title="tr('showRibbon') + ' · Ctrl + F1'"
    @click="toggleRibbon"
  />
</template>
