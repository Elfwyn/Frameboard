<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useTransport } from '../transport'

const props = defineProps<{ start: number; span: number }>()
const { peaks } = useTransport()
const svg = ref<SVGSVGElement>()
const width = ref(1)
let observer: ResizeObserver
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.max(1, Math.floor(entry.contentRect.width))
  })
  observer.observe(svg.value!)
})
onUnmounted(() => observer.disconnect())
// Render only the visible range. Maximums keep short transients visible at full length.
const path = computed(() => {
  const data = peaks.value
  if (!data) return { d: '', inner: '' }
  /**
   * Map a waveform column to the peak buffer.
   * @param x - Horizontal pixel position.
   * @returns The sample bin index.
   */
  const edge = (x: number) => Math.floor((props.start + (props.span * x) / width.value) * 500)
  let d = '',
    inner = ''
  for (let x = 0; x < width.value; x++) {
    const a = edge(x),
      b = Math.min(data.length, Math.max(a + 1, edge(x + 1)))
    let high = 0
    let sum = 0
    for (let i = a; i < b; i++) {
      high = Math.max(high, data[i])
      sum += data[i]
    }
    const avg = Math.round(sum / (b - a))
    if (avg) inner += 'M' + (x + 0.5) + ' ' + (256 - avg) + 'v' + 2 * avg
    if (high) d += 'M' + (x + 0.5) + ' ' + (256 - high) + 'v' + 2 * high
  }
  return { d, inner }
})
</script>
<template>
  <svg ref="svg" :viewBox="'0 -22 ' + width + ' 556'" preserveAspectRatio="none" aria-hidden="true">
    <path :d="path.d" stroke="currentColor" opacity=".48" fill="none" stroke-width="1.1" />
    <path :d="path.inner" stroke="currentColor" fill="none" stroke-width="1.1" />
  </svg>
</template>
<style scoped>
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
