<script setup lang="ts">
import SceneThumb from '@/ui/scene/SceneThumb.vue'
import HistoryButtons from '@/ui/HistoryButtons.vue'
import ImageControls from './ImageControls.vue'
import { computed, ref } from 'vue'
import { tr } from '@/app/i18n'
import { type Scene } from '@/project/model'
import { type ImageLook } from './imageLook'
import { compose } from '@/project/timeline/spans'
import { dialogHistory, historyKey } from '@/project/editHistory'

const props = defineProps<{ scenes: Scene[]; index: number }>()
const emit = defineEmits<{ close: []; apply: [value: Scene] }>()
const scene = props.scenes[props.index]
const look = ref<ImageLook>({ ...scene.look })
const { canUndo, canRedo, step } = dialogHistory(
  () => look.value,
  (snapshot) => {
    look.value = snapshot
  },
)
const draft = computed(() => ({ ...scene, look: look.value }))
const rows = computed(() => props.scenes.map((s) => (s.id === scene.id ? draft.value : s)))
const preview = computed(() => compose(rows.value).frames[props.index])
</script>
<template>
  <q-dialog :model-value="true" @hide="emit('close')">
    <q-card @keydown.capture="historyKey($event, step)" data-help-screen="look" class="image-dialog">
      <strong>{{ tr('adjustImage') }} · {{ tr('backgroundLayer') }}</strong>
      <SceneThumb :scene="preview" :scenes="rows" />
      <ImageControls :look="look" @patch="look = { ...look, ...$event }" />
      <div class="row items-center">
        <HistoryButtons :can-undo="canUndo" :can-redo="canRedo" @step="step" /><q-space />
        <q-btn no-caps flat v-close-popup :label="tr('cancel')" />
        <q-btn
          no-caps
          unelevated
          color="primary"
          class="apply-look"
          :label="tr('applySpan')"
          @click="emit('apply', draft)"
        />
      </div>
    </q-card>
  </q-dialog>
</template>
<style scoped>
.image-dialog {
  display: grid;
  gap: 14px;
  width: 460px;
  padding: 20px;
  background: #fffef8;
}
.image-dialog .scene-thumb {
  background: #fff;
  box-shadow: 0 0 0 1px #0001;
}
</style>
