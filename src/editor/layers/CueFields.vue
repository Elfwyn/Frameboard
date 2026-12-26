<script setup lang="ts">
import { tr } from '@/app/i18n'
import { curves, type Cue } from '@/project/layers/effects'
import { clamp } from '@/project/timeline/motion'
import { durationText } from '@/project/timeline/time'

const props = defineProps<{ cue: Cue; duration: number; pan?: boolean; layer?: boolean }>()
const emit = defineEmits<{ patch: [value: Partial<Cue>] }>()
/**
 * Emit an updated timing property.
 * @param key - Field name.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function change(key: 'from' | 'to', e: Event) {
  const el = e.target as HTMLInputElement
  const n = el.valueAsNumber
  const { duration, cue } = props
  const tick = Math.min(1, 0.01 / duration)
  const value = Number.isFinite(n)
    ? key === 'from'
      ? clamp(n / duration, 0, Math.max(0, (cue.to ?? 1) - tick))
      : clamp(n / duration, Math.min(1, (cue.from ?? 0) + tick), 1)
    : (cue[key] ?? (key === 'from' ? 0 : 1))
  el.value = String(+(value * duration).toFixed(2))
  emit('patch', { [key]: value })
}
</script>
<template>
  <div class="cue-times" :data-help="layer ? 'move' : 'cue'">
    <label v-for="k in ['from', 'to'] as const"
      >{{ tr(k) }} (s)
      <input
        :data-cue="k"
        type="number"
        step="0.01"
        min="0"
        :max="duration"
        :value="+((cue[k] ?? (k === 'from' ? 0 : 1)) * duration).toFixed(2)"
        @change="change(k, $event)"
      />
    </label>
  </div>
  <label
    >{{ tr('easing') }}
    <select
      :data-help="layer ? 'move' : 'cue'"
      :value="cue.curve || 'smooth'"
      @change="emit('patch', { curve: ($event.target as HTMLSelectElement).value as Cue['curve'] })"
    >
      <option v-for="curve in curves" :value="curve">{{ tr(curve) }}</option>
    </select>
  </label>
  <label v-if="pan"
    >{{ tr('panCrop') }}
    <select
      :value="cue.magnification || 0"
      @change="
        emit('patch', { magnification: Number(($event.target as HTMLSelectElement).value) || undefined })
      "
    >
      <option value="0">{{ tr('automatic') }}</option>
      <option v-for="n in [1.25, 1.5, 2, 3, 4, 6, 8]" :value="n">{{ durationText(n) }}×</option>
    </select>
  </label>
  <q-checkbox
    dense
    :model-value="!!cue.reverse"
    :label="tr('reverse')"
    @update:model-value="emit('patch', { reverse: $event })"
  />
</template>
<style>
.cue-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 272px;
  padding: 14px;
  font-size: 13px;
}
.cue-fields label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  color: #57564d;
}
.cue-fields select,
.cue-fields input[type='number'] {
  background: #fffef7;
  color: #262832;
  border: 1px solid #c5c2b9;
  border-radius: 4px;
  padding: 5px;
  width: 100%;
  font-size: 14px;
}
.cue-fields .q-checkbox {
  min-height: 24px;
}
.cue-times {
  display: flex;
  gap: 10px;
}
.cue-times label {
  flex: 1;
}
</style>
