<script setup lang="ts">
import LayerStack from './LayerStack.vue'
import Overlay from './Overlay.vue'
import { computed } from 'vue'
import { imageStyle } from '@/media/images/imageLook'
import { sceneImage } from '@/project/storage/images'
import { type Scene } from '@/project/model'

const props = defineProps<{ scene: Scene; scenes: Scene[] }>()
const ink = computed(() => props.scene.marks.filter((m) => m.type === 'pen'))
</script>
<template>
  <span class="scene-thumb">
    <img
      v-if="scene.image"
      :src="sceneImage(scene)"
      :style="imageStyle(scene)"
      draggable="false"
      alt=""
    />
    <q-icon v-else-if="!scene.marks.length" name="o_image" />
    <Overlay v-if="scene.marks.length" :marks="ink">
      <LayerStack :scene="scene" :scenes="scenes" />
    </Overlay>
  </span>
</template>
<style scoped>
.scene-thumb {
  display: grid;
  place-items: center;
  aspect-ratio: 16/9;
  width: 100%;
  position: relative;
  overflow: hidden;
  background: #fffef9;
  color: #77766d;
}
img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: contain;
  inset: 0;
}
</style>
