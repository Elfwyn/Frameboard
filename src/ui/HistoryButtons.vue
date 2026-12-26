<script setup lang="ts">
import { tr } from '@/app/i18n'

defineProps<{ canUndo: boolean; canRedo: boolean }>()
defineEmits<{ step: [redo: boolean] }>()
</script>
<template>
  <div class="history-buttons" @keydown.enter.stop @keydown.space.stop>
    <button
      type="button"
      class="step-back"
      :aria-label="tr('undo')"
      :title="tr('undo') + ' · ' + tr('undoKey')"
      :disabled="!canUndo"
      @click="$emit('step', false)"
    >
      <q-icon name="undo" />
    </button>
    <button
      type="button"
      class="step-forward"
      :aria-label="tr('redo')"
      :title="tr('redo') + ' · ' + tr('redoKey')"
      :disabled="!canRedo"
      @click="$emit('step', true)"
    >
      <q-icon name="redo" />
    </button>
  </div>
</template>
<style scoped>
.history-buttons {
  display: inline-flex;
  flex: none;
  gap: 2px;
}
.history-buttons button {
  width: 32px;
  height: 32px;
  font-size: 20px;
  border-radius: 5px;
  color: #294043;
}
.history-buttons button:disabled {
  opacity: 0.3;
  cursor: default;
}
.history-buttons button:enabled:hover {
  background: #d7e7e2;
}
</style>
