<script setup lang="ts">
import { computed } from 'vue'
import { tr } from '@/app/i18n'
import { type ImageLook } from './imageLook'

const props = defineProps<{
  look?: ImageLook
  inline?: boolean
  disabled?: boolean
  size?: { percent: number; max: number }
}>()
const emit = defineEmits<{ patch: [value: ImageLook, scale?: number] }>()
// A click on a slider track can emit input before focus. Group that first
// change with the rest of the drag in editHistory.
/**
 * Focus the active slider before grouping changes.
 * @param input - Slider event ({ target }).
 * @returns Nothing.
 */
function focusRange({ target }: PointerEvent) {
  if (target instanceof HTMLInputElement && target.type === 'range')
    target.focus({ preventScroll: true })
}
const controls = computed(() => [
  {
    key: 'opacity',
    label: tr('opacity'),
    field: 'opacity-percent',
    unit: '%',
    min: 0,
    max: 100,
    value: Math.round((props.look?.opacity ?? 1) * 1000) / 10,
  },
  {
    key: 'rotation',
    label: tr('rotation'),
    field: 'degrees',
    unit: '°',
    min: -180,
    max: 180,
    value: props.look?.rotation ?? 0,
  },
  ...(props.size
    ? [
        {
          key: 'scale',
          label: tr('motifSize'),
          field: 'scale-percent',
          unit: '%',
          min: 5,
          max: props.size.max,
          value: props.size.percent,
        },
      ]
    : []),
])
type Control = (typeof controls.value)[number]
/**
 * Apply a numeric change from an image control.
 * @param control - Control descriptor.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function adjust(control: Control, e: Event) {
  const input = e.target as HTMLInputElement
  const raw = input.valueAsNumber
  const value = Number.isFinite(raw)
    ? Math.max(control.min, Math.min(control.max, Math.round(raw * 10) / 10))
    : control.value
  if (input.type === 'number') input.value = String(value)
  if (value === control.value) return
  if (control.key === 'scale') emit('patch', {}, value / 100)
  else if (control.key === 'opacity') emit('patch', { opacity: value / 100 })
  else emit('patch', { rotation: value })
}
// Keep the opacity slider's one-point keyboard increments alongside decimal input.
/**
 * Adjust opacity in keyboard increments.
 * @param control - Opacity control.
 * @param event - Originating user interface event.
 * @returns Nothing.
 */
function stepOpacity(control: Control, event: KeyboardEvent) {
  if (control.key !== 'opacity' || event.altKey || event.ctrlKey || event.metaKey) return
  const keys = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']
  const index = keys.indexOf(event.key)
  if (index < 0) return
  event.preventDefault()
  const input = event.target as HTMLInputElement
  input.stepUp(index < 2 ? -10 : 10)
  adjust(control, event)
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
</script>
<template>
  <div
    data-help-panel="look"
    class="image-controls"
    :class="{ 'inline-look': inline, 'with-size': size }"
    @pointerdown="focusRange"
    @keydown.enter.stop
    @keydown.space.stop
  >
    <div v-for="control in controls" :key="control.key" class="adjustment">
      <label>
        {{ control.label }}
        <input
          :class="'image-' + control.key"
          type="range"
          :disabled="disabled"
          :min="control.min"
          :max="control.max"
          step="0.1"
          :value="control.value"
          :aria-valuetext="control.value + ' ' + control.unit"
          @input="adjust(control, $event)"
          @keydown="stepOpacity(control, $event)"
        />
      </label>
      <div>
        <input
          :class="control.field"
          type="number"
          :disabled="disabled"
          :min="control.min"
          :max="control.max"
          step="0.1"
          :aria-label="control.unit === '%' ? control.label + ' (%)' : control.label"
          :value="control.value"
          @change="adjust(control, $event)"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />
        {{ control.unit }}
      </div>
    </div>
    <div class="mirrors">
      <button
        v-for="axis of ['mirrorX', 'mirrorY'] as const"
        :key="axis"
        type="button"
        :disabled="disabled"
        :class="axis"
        :aria-pressed="!!look?.[axis]"
        :title="tr(axis)"
        :aria-label="tr(axis)"
        @click="emit('patch', { [axis]: !look?.[axis] })"
      >
        <q-icon name="flip" :class="{ vertical: axis === 'mirrorY' }" /><span>{{ tr(axis) }}</span>
      </button>
      <button
        type="button"
        :disabled="disabled"
        class="reset-look"
        :aria-label="tr('reset')"
        :title="tr('reset')"
        @click="
          emit(
            'patch',
            {
              opacity: undefined,
              rotation: undefined,
              mirrorX: undefined,
              mirrorY: undefined,
            },
            size ? 1 : undefined,
          )
        "
      >
        <q-icon name="restart_alt" /><span v-if="!inline">{{ tr('reset') }}</span>
      </button>
    </div>
  </div>
</template>
<style scoped src="./ImageControls.css"></style>
