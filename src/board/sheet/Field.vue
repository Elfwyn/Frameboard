<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps<{ value: string; label: string; placeholder?: string }>()
defineEmits<{ update: [value: string] }>()
const el = ref<HTMLTextAreaElement>()
/**
 * Grow the scene text area to match its content.
 * @returns Nothing.
 */
function fit() {
  if (el.value) {
    el.value.style.height = '0px'
    el.value.style.height = el.value.scrollHeight + 'px'
  }
}
let observer: ResizeObserver
onMounted(() => {
  fit()
  observer = new ResizeObserver(fit)
  observer.observe(el.value!.parentElement!)
})
watch(() => [props.value, props.placeholder, props.label], fit, { flush: 'post' })
onUnmounted(() => observer.disconnect())
</script>
<template>
  <textarea
    :aria-label="label"
    rows="1"
    :placeholder="placeholder || label"
    ref="el"
    :value="value"
    @input="$emit('update', ($event.target as HTMLTextAreaElement).value)"
  />
</template>
