<script setup lang="ts">
import { depth } from '@/project/layers/layerOrder'
import { svgLook } from '@/media/images/imageLook'
import { cropRect } from '@/media/images/crop'
import { computed, useId } from 'vue'
import { isLayer, type LayerMark } from '@/project/layers/effects'
import { layerShape } from '@/project/layers/geometry'
import { layerState } from '@/project/layers/animation'
import { images, sceneImage } from '@/project/storage/images'
import { type Scene } from '@/project/model'
import { cameraTransform } from '@/project/timeline/motion'

const props = defineProps<{
  scene: Scene
  scenes: Scene[]
  time?: number
  footage?: string[]
  pick?: Map<LayerMark, number>
}>()
const prefix = 'layer-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
const layers = computed(() =>
  props.scene.marks.filter(isLayer).map((mark, i) => {
    const l = mark.layer
    const source = l.source ? props.scenes.find((s) => s.id === l.source) : undefined
    const state = layerState(mark, props.time)
    const cutout = (mark.type === 'mask' && !l.flip) || !!l.behind
    // Only reuse source artwork and pen strokes. No nested references or recursive rendering.
    const art = cutout ? props.scene : source
    const background = props.footage?.[i + 1] || (source ? sceneImage(source) : images[l.image || ''])
    return {
      ...state,
      // Let the browser hit-test the composited artwork through its actual
      // clip paths, transforms and stacking order. Only the editor supplies IDs.
      pick:
        !l.locked &&
        state.alpha > 0 &&
        art?.look?.opacity !== 0 &&
        (mark.type === 'pip' || (mark.type === 'mask' && l.flip))
          ? props.pick?.get(mark)
          : undefined,
      // A picture-in-picture is a transformed window. Rotate its clip and wipe
      // along with the cropped image, keeping masks and split edges stationary.
      windowTransform:
        mark.type === 'pip'
          ? svgLook(art?.look, state.box.x + state.box.w / 2, state.box.y + state.box.h / 2)
          : undefined,
      splitTransform:
        mark.type === 'split'
          ? svgLook(l, state.box.x + state.box.w / 2, state.box.y + state.box.h / 2)
          : undefined,
      mark,
      cutout,
      source,
      art,
      src: cutout ? props.footage?.[0] || sceneImage(props.scene) : background,
      background,
      id: prefix + '-' + i,
      camera:
        art && l.follow && props.time !== undefined ? cameraTransform(art, state.local) : undefined,
    }
  }),
)
// Keep each footage slot tied to its source. A shared backdrop and the
// local inset are separate visible rows, even though they share a clip.
const paint = computed(() => {
  const rank = depth(props.scene)
  const active = layers.value.filter((l) => l.active)
  const inset = active.some((l) => l.mark.layer.behind)
  type RenderLayer = (typeof active)[number]
  const passes: { layer: RenderLayer | null; rank: number; key: string; inset: boolean }[] = []
  for (const layer of active) {
    passes.push({ layer, rank: rank(layer.mark), key: layer.id, inset: false })
    if (layer.mark.layer.behind && layer.source?.id !== props.scene.id)
      passes.push({ layer, rank: rank(null), key: layer.id + '-inset', inset: true })
  }
  // The host normally paints the base image below the SVG. Redraw it only
  // if the user moved a layer underneath it.
  const redraw = !inset && passes.some((p) => p.rank > rank(null))
  if (redraw) passes.push({ layer: null, rank: rank(null), key: 'base', inset: false })
  passes.sort((a, b) => b.rank - a.rank)
  return { clear: inset || redraw, passes }
})
</script>
<template>
  <rect v-if="paint.clear" width="1280" height="720" fill="white" pointer-events="none" />
  <g v-for="{ layer, key, inset } in paint.passes" :key="key" class="montage" pointer-events="none">
    <g
      v-if="!layer"
      data-artwork="base"
      :pointer-events="pick && scene.look?.opacity !== 0 ? 'visiblePainted' : undefined"
      :style="{
        transform: time === undefined ? undefined : cameraTransform(scene, time),
        transformOrigin: '0 0',
      }"
    >
      <image
        v-if="scene.image"
        :href="footage?.[0] || sceneImage(scene)"
        :opacity="scene.look?.opacity"
        :transform="svgLook(scene.look)"
        v-bind="cropRect(scene.crop)"
      />
      <template v-for="m in scene.marks">
        <polyline
          v-if="m.type === 'pen'"
          :points="m.points?.join(' ')"
          :stroke-width="m.width"
          :stroke="m.color"
        />
      </template>
    </g>
    <g
      v-else
      :data-layer="inset ? undefined : layer.mark.type"
      :data-artwork="inset ? 'inset' : layer.mark.layer.behind ? 'backdrop' : 'layer'"
    >
      <defs v-if="inset || !layer.mark.layer.behind">
        <clipPath :id="layer.id"><path clip-rule="evenodd" :d="layerShape(layer.mark)" /></clipPath>
        <clipPath :id="layer.id + '-wipe'">
          <rect
            :x="layer.box.x"
            :y="layer.box.y"
            :width="layer.box.w * layer.wipe"
            :height="layer.box.h"
          />
        </clipPath>
      </defs>
      <g
        v-if="layer.cutout && !inset"
        :pointer-events="pick && layer.mark.layer.opacity !== 0 ? 'visiblePainted' : undefined"
        :opacity="layer.mark.layer.behind ? layer.mark.layer.opacity : undefined"
      >
        <g :transform="layer.mark.layer.behind ? svgLook(layer.mark.layer) : undefined">
          <rect v-if="!layer.mark.layer.behind" width="1280" height="720" fill="white" />
          <image
            v-if="layer.background"
            :href="layer.background"
            :opacity="layer.source?.look?.opacity"
            :transform="svgLook(layer.source?.look)"
            v-bind="cropRect(layer.source?.crop)"
            :preserveAspectRatio="
              layer.mark.layer.behind && !layer.source?.crop ? 'xMidYMid slice' : undefined
            "
          />
          <template v-for="m in layer.source?.marks">
            <polyline
              v-if="m.type === 'pen'"
              :points="m.points?.join(' ')"
              :stroke-width="m.width"
              :stroke="m.color"
            />
          </template> </g
      ></g>
      <g
        v-if="inset || !layer.mark.layer.behind"
        :transform="layer.transform + (layer.windowTransform || '')"
        :opacity="layer.alpha"
      >
        <g :clip-path="'url(#' + layer.id + '-wipe)'">
          <g
            :clip-path="'url(#' + layer.id + ')'"
            :data-pick="layer.pick"
            :pointer-events="layer.pick === undefined ? undefined : 'visiblePainted'"
          >
            <image
              v-if="
                layer.mark.type === 'pip' &&
                !layer.cutout &&
                layer.mark.layer.fillBox &&
                layer.mark.layer.image
              "
              :href="layer.src"
              :x="layer.box.x"
              :y="layer.box.y"
              :width="layer.box.w"
              :height="layer.box.h"
              :preserveAspectRatio="layer.align"
            />
            <g v-else :transform="layer.placement || layer.splitTransform">
              <svg
                :x="layer.box.x"
                :y="layer.box.y"
                :width="layer.box.w"
                :height="layer.box.h"
                viewBox="0 0 1280 720"
                :preserveAspectRatio="layer.align"
                overflow="hidden"
              >
                <g :style="{ transform: layer.camera, transformOrigin: '0 0' }">
                  <svg v-if="layer.src" width="1280" height="720" overflow="hidden">
                    <image
                      :href="layer.src"
                      :opacity="layer.art?.look?.opacity"
                      :transform="layer.mark.type === 'pip' ? undefined : svgLook(layer.art?.look)"
                      v-bind="cropRect(layer.art?.crop)"
                    />
                  </svg>
                  <template v-for="m in layer.art?.marks">
                    <polyline
                      v-if="m.type === 'pen'"
                      :points="m.points?.join(' ')"
                      :stroke-width="m.width"
                      :stroke="m.color"
                    />
                  </template>
                </g>
              </svg>
            </g>
          </g>
        </g>
      </g>
    </g>
  </g>
</template>
