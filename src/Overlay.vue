<script setup lang="ts">
import { computed } from 'vue'
import type { Mark } from './model'
import { motifTransform, layerShape, isLayer, maskPoints } from './effects'
import { bounds } from './motion'
const props = defineProps<{ marks: Mark[]; selected?: number; selecting?: boolean }>()
// Paint the sketch under composited layers and all direction guides above them.
// Mark indices always refer to the unmodified scene, including during selection.
const paintOrder = computed(() => {
  const ink: number[] = [],
    guides: number[] = []
  props.marks.forEach((m, i) => {
    if (!m.layer?.hidden) (m.type === 'pen' ? ink : guides).push(i)
  })
  return [...ink, -1, ...guides]
})
function head(m: Mark) {
  const dx = m.b[0] - m.a[0],
    dy = m.b[1] - m.a[1]
  return 'translate(' + m.b.join(' ') + ') rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')'
}
</script>
<template>
  <svg
    class="overlay"
    viewBox="0 0 1280 720"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <template v-for="i in paintOrder" :key="i">
      <slot v-if="i === -1" />
      <g
        v-for="m in i < 0 ? [] : [marks[i]]"
        :data-mark="i"
        :data-kind="m.type"
        :transform="isLayer(m) ? motifTransform(m) : undefined"
        :class="{ 'selected-mark': i === selected }"
        :stroke="m.color"
        :stroke-width="m.width"
      >
        <template v-if="isLayer(m)">
          <path
            :d="layerShape(m)"
            fill-rule="evenodd"
            :fill="
              (i === selected || selecting) && (m.type === 'pip' || (m.type === 'mask' && m.layer.flip))
                ? 'transparent'
                : 'none'
            "
            stroke="transparent"
            stroke-width="24"
          />
          <path :d="layerShape(m)" :stroke-width="3" stroke-dasharray="14 7" fill="none" />
          <line
            v-if="m.type === 'split'"
            :x1="m.a[0]"
            :y1="m.a[1]"
            :x2="m.b[0]"
            :y2="m.b[1]"
            stroke-width="4"
          />
          <g v-if="m.layer.travel" stroke-width="4">
            <line
              :x1="m.layer.travel[0][0]"
              :y1="m.layer.travel[0][1]"
              :x2="m.layer.travel[1][0]"
              :y2="m.layer.travel[1][1]"
            />
            <path
              :transform="head({ ...m, a: m.layer.travel[0], b: m.layer.travel[1] })"
              d="M-25 -14 L0 0 -25 14"
            />
          </g>
        </template>
        <template v-else-if="m.type === 'arrow' || m.type === 'note'">
          <line
            :x1="m.a[0]"
            :y1="m.a[1]"
            :x2="m.b[0]"
            :y2="m.b[1]"
            stroke="transparent"
            stroke-width="26"
          />
          <line :x1="m.a[0]" :y1="m.a[1]" :x2="m.b[0]" :y2="m.b[1]" />
          <path :transform="head(m)" d="M-32 -19 L0 0 -32 19" />
        </template>
        <template v-else-if="m.type === 'zoom' || m.type === 'start'">
          <g v-for="r in [bounds(m)]" :key="r.x">
            <rect
              v-if="selecting"
              :x="r.x"
              :y="r.y"
              :width="r.w"
              :height="r.h"
              stroke="transparent"
              stroke-width="18"
              vector-effect="non-scaling-stroke"
            />
            <rect
              :x="r.x"
              :y="r.y"
              :width="r.w"
              :height="r.h"
              fill="none"
              :stroke-dasharray="m.type === 'start' ? '16 10' : undefined"
            />
            <path
              :d="
                'M' +
                r.x +
                ' ' +
                (r.y + 32) +
                'v-32h32 M' +
                (r.x + r.w - 32) +
                ' ' +
                r.y +
                'h32v32 M' +
                (r.x + r.w) +
                ' ' +
                (r.y + r.h - 32) +
                'v32h-32 M' +
                (r.x + 32) +
                ' ' +
                (r.y + r.h) +
                'h-32v-32'
              "
              :stroke-width="m.width + 5"
            />
          </g>
        </template>
        <text
          v-else-if="m.type === 'text'"
          :x="m.a[0]"
          :y="m.a[1]"
          :font-size="32 + m.width * 2"
          font-family="Inter Variable, Klee One, sans-serif"
          font-weight="bold"
          :fill="m.color"
          stroke="white"
          stroke-width="5"
          paint-order="stroke"
        >
          {{ m.text }}
        </text>
        <template v-else>
          <!-- Give thin strokes a generous hit area without changing the saved line. -->
          <polyline
            v-if="selecting"
            :points="m.points?.join(' ')"
            stroke-width="18"
            vector-effect="non-scaling-stroke"
            :stroke="i === selected ? '#42a5ff80' : 'transparent'"
          />
          <polyline :points="m.points?.join(' ')" />
        </template>
        <template v-if="i === selected && !m.layer?.locked">
          <circle
            v-for="(p, k) in m.type === 'mask'
              ? maskPoints(m)
              : m.type === 'text' || m.type === 'pen'
                ? [m.a]
                : [m.a, m.b]"
            :key="k"
            :data-handle="k"
            :cx="p[0]"
            :cy="p[1]"
            :r="m.type === 'mask' ? 6 : 10"
            stroke="#2269d6"
            fill="white"
            stroke-width="4"
          />
        </template>
      </g>
    </template>
  </svg>
</template>
