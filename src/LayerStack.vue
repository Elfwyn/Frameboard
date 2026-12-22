<script setup lang="ts">
import { svgLook } from './imageLook'
import { cropRect } from './crop'
import { computed, useId } from 'vue'
import { isLayer, layerShape, layerState } from './effects'
import { images, sceneImage, type Scene } from './model'
import { cameraTransform } from './motion'

const props = defineProps<{ scene: Scene; scenes: Scene[]; time?: number; footage?: string[] }>()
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
</script>
<template>
  <!-- The local picture moves into the inset. Clear the full-size copy once,
       below all backdrops, so it cannot bleed through a translucent background. -->
  <rect
    v-if="layers.some((l) => l.active && l.mark.layer.behind)"
    width="1280"
    height="720"
    fill="white"
  />
  <g v-for="layer in layers" :key="layer.id" class="montage" pointer-events="none">
    <g v-if="layer.active" :data-layer="layer.mark.type">
      <defs>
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
      <g v-if="layer.cutout" :opacity="layer.mark.layer.behind ? layer.mark.layer.opacity : undefined">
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
        v-if="!(layer.mark.layer.behind && layer.source?.id === scene.id)"
        :transform="layer.transform + (layer.windowTransform || '')"
        :opacity="layer.alpha"
      >
        <g :clip-path="'url(#' + layer.id + '-wipe)'">
          <g :clip-path="'url(#' + layer.id + ')'">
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
