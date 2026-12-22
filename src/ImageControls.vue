<script setup lang="ts">
import { computed } from 'vue'
import { tr } from './i18n'
import type { ImageLook } from './imageLook'
const props = defineProps<{
  look?: ImageLook
  inline?: boolean
  disabled?: boolean
  size?: { percent: number; max: number }
}>()
const emit = defineEmits<{ patch: [value: ImageLook, scale?: number] }>()
// A click on a slider track can emit input before focus. Group that first
// change with the rest of the drag in editHistory.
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
<style scoped>
.image-controls {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font:
    500 13px 'Inter Variable',
    sans-serif;
}
.adjustment {
  display: grid;
  align-items: end;
  grid-template-columns: 1fr 78px;
  text-align: right;
  gap: 8px;
}
.adjustment label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  text-align: left;
}
.adjustment input[type='range'] {
  width: 100%;
  margin: 0;
  accent-color: #20746a;
  cursor: ew-resize;
}
.adjustment input[type='number'] {
  width: 61px;
  background: #fffef7;
  color: var(--pen);
  border: 1px solid #c5c2b9;
  border-radius: 4px;
  padding: 4px;
  font-size: 13px;
}
.mirrors {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.mirrors button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-radius: 5px;
  padding: 6px 9px;
  background: #e8e8e2;
}
.mirrors .vertical {
  transform: rotate(90deg);
}
.mirrors .q-icon {
  font-size: 19px;
}
.mirrors button:hover {
  background: #d7e7e2;
}
.mirrors button[aria-pressed='true'] {
  color: white;
  background: #236a61;
}
.mirrors .reset-look {
  margin-left: auto;
  background: none;
  font-size: 12px;
}
@container (max-width:480px) {
  .mirrors button:not(.reset-look) span {
    display: none;
  }
}

/* Keep the ribbon height stable as the selection changes. */
.inline-look {
  container-type: normal;
  display: grid;
  flex: none;
  grid-template-columns: max-content clamp(100px, 12vw, 210px) 76px auto;
  grid-template-rows: repeat(2, 28px);
  gap: 1px 8px;
  align-items: center;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.inline-look .adjustment,
.inline-look .adjustment label {
  display: contents;
}
.inline-look .adjustment input[type='range'] {
  height: 26px;
}
.inline-look .adjustment input[type='number'] {
  font: inherit;
  padding: 2px 3px;
  height: 24px;
}
.inline-look .mirrors {
  grid-column: 4;
  grid-row: 1 / -1;
  display: grid;
  grid-template-rows: repeat(2, 27px);
  gap: 2px;
  margin: 0;
}
.inline-look.with-size {
  grid-template-rows: repeat(3, 21px);
}
.with-size .adjustment input[type='range'] {
  height: 20px;
}
.adjustment > div {
  display: flex;
  align-items: center;
  gap: 3px;
}
.inline-look.with-size .adjustment input[type='number'] {
  height: 20px;
  padding-block: 0;
}
.inline-look .mirrors button {
  padding: 3px 6px;
}
.inline-look .mirrors span {
  display: none;
}
.inline-look .reset-look {
  grid-column: 2;
  grid-row: 1 / 3;
  align-self: center;
}
.inline-look :disabled {
  opacity: 0.45;
  cursor: default;
}
@media (max-width: 640px) {
  .inline-look {
    order: -1;
    grid-template-columns: max-content clamp(76px, 24vw, 145px) 76px auto;
    gap: 1px 5px;
  }
}
</style>
