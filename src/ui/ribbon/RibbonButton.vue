<script setup lang="ts">
defineProps<{ label: string; icon: string; active?: boolean; disabled?: boolean }>()
</script>
<template>
  <button
    type="button"
    class="ribbon-command"
    :title="label"
    :aria-label="label"
    :aria-pressed="active"
    :disabled="disabled"
  >
    <q-icon :name="icon" />
    <span>{{ label }}</span>
    <q-icon v-if="$slots.default" class="disclosure" name="arrow_drop_down" />
    <q-menu class="ribbon-popup" v-if="$slots.default" anchor="bottom start" self="top start" no-refocus>
      <slot />
    </q-menu>
  </button>
</template>
<style scoped>
.ribbon-command {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  gap: 3px;
  flex-shrink: 0;
  height: 60px;
  min-width: 58px;
  max-width: 108px;
  padding: 3px 7px;
  border-radius: 6px;
  color: #292b29;
  font:
    500 12px/1.14 'Inter Variable',
    'Klee One',
    sans-serif;
}
.ribbon-command span {
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-wrap: balance;
}
.ribbon-command .q-icon {
  font-size: 22px;
  color: #17665e;
}
.ribbon-command .disclosure {
  position: absolute;
  right: 1px;
  top: 3px;
  font-size: 16px;
}
.ribbon-command:disabled {
  opacity: 0.39;
  cursor: default;
}
.ribbon-command:hover:not(:disabled),
.ribbon-command[aria-expanded='true'] {
  background: #e2eee9;
}
.ribbon-command[aria-pressed='true'] {
  background: #c9e6db;
  box-shadow: inset 0 0 0 1px #98bdb3;
}
</style>
