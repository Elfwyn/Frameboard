<script setup lang="ts">
import { inject } from 'vue'
import { tr, term } from '@/app/i18n'
import { EditorContext } from '@/editor/useEditor'
import { clamp, transitions, transitionTime } from '@/project/timeline/motion'

const { draft, remember } = inject(EditorContext)!

/**
 * Clamp the transition duration and normalize its input.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function changeBlend(e: Event) {
  const input = e.target as HTMLInputElement
  const n = input.valueAsNumber
  if (Number.isFinite(n)) {
    remember()
    draft.value.transitionDuration = clamp(n, 0.01, draft.value.duration)
  }
  input.value = String(transitionTime(draft.value))
}

/**
 * Set the outgoing scene transition.
 * @param t - Transition name.
 * @returns Nothing.
 */
function setTransition(t: string) {
  remember()
  draft.value.transition = t
}
</script>
<template>
  <q-list>
    <div class="cue-fields" data-help-panel="transition">
      <label>
        {{ tr('transitionTime') }} (s)
        <input
          type="number"
          step="0.01"
          min="0.01"
          :max="draft.duration"
          :value="+transitionTime(draft).toFixed(3)"
          @change="changeBlend"
        />
      </label>
    </div>
    <q-item v-for="t in transitions" :key="t" clickable v-close-popup="2" @click="setTransition(t)">
      {{ term(t) }}<q-icon v-if="draft.transition === t" name="done" />
    </q-item>
  </q-list>
</template>
