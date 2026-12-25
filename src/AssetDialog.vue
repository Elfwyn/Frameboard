<script setup lang="ts">
import { computed, ref } from 'vue'
import { tr } from './i18n'
import { clone, number, sceneImage, type Board } from './model'
import type { LayerMark } from './effects'
import { compose, type Strip } from './spans'
import { seconds } from './time'
import HistoryButtons from './HistoryButtons.vue'
import { dialogHistory, historyKey } from './editHistory'
import ImageControls from './ImageControls.vue'
import { imageStyle, type ImageLook } from './imageLook'
import LayerStack from './LayerStack.vue'
import Overlay from './Overlay.vue'
const props = defineProps<{ board: Board; strip: Strip; row: number }>()
const emit = defineEmits<{
  close: []
  edit: [value?: LayerMark]
  remove: []
  apply: [value: LayerMark]
}>()
const { owner, mark } = props.strip
const scenes = props.board.scenes
function initialSource() {
  if (mark?.layer.image) return 'image:' + mark.layer.image
  if (mark?.layer.source) return 'scene:' + mark.layer.source
  if (mark) return ''
  const gallery = props.board.gallery
  const image = gallery?.find((item) => item.image !== scenes[owner].image) ?? gallery?.[0]
  if (image) return 'image:' + image.image
  const neighbor = scenes[owner - 1] ?? scenes[owner + 1]
  return neighbor ? 'scene:' + neighbor.id : ''
}
const look = ref<ImageLook>({})
const source = ref(initialSource())
const last = ref(props.strip.last)
const behind = ref(!!mark?.layer.behind)
const cursor = ref(props.row)
const corners = [
  [818, 38],
  [818, 440],
  [38, 440],
  [38, 38],
]
const corner = ref(-1)
const { canUndo, canRedo, step } = dialogHistory(
  () => ({
    source: source.value,
    last: last.value,
    behind: behind.value,
    corner: corner.value,
    look: look.value,
  }),
  (snapshot) => {
    source.value = snapshot.source
    last.value = snapshot.last
    behind.value = snapshot.behind
    corner.value = snapshot.corner
    look.value = snapshot.look
  },
)
const draft = computed<LayerMark>(() => {
  const m: LayerMark = mark
    ? clone(mark)
    : {
        id: crypto.randomUUID(),
        type: 'pip',
        a: [818, 440],
        b: [1242, 680],
        color: '#287aab',
        width: 3,
        layer: { framing: 'centreCrop' },
      }
  const l = Object.assign(m.layer, look.value)
  if (m.type === 'pip') {
    l.behind = behind.value
    l.image = source.value.startsWith('image:') ? source.value.slice(6) : undefined
    l.source = source.value.startsWith('scene:') ? source.value.slice(6) : undefined
    if (corner.value >= 0) {
      const [x, y] = corners[corner.value]
      m.a = [x, y]
      m.b = [x + 424, y + 240]
    }
  }
  l.through = last.value > owner ? scenes[last.value].id : undefined
  return m
})
const frames = computed(() => {
  const s = scenes[owner]
  const marks = mark ? s.marks.map((m) => (m === mark ? draft.value : m)) : [...s.marks, draft.value]
  const rows = scenes.slice()
  rows[owner] = { ...s, marks }
  return compose(rows).frames
})
const duration = computed(() => scenes.slice(owner, last.value + 1).reduce((n, s) => n + s.duration, 0))
const displayed = computed(() => Math.min(cursor.value, last.value))
const samples = computed(() => {
  const at = Math.max(owner, Math.min(last.value - 2, displayed.value - 1))
  return frames.value.slice(at, Math.min(last.value + 1, at + 3)).map((s, k) => ({ s, i: k + at }))
})
const valid = computed(
  () =>
    !!mark || (source.value.startsWith('image:') ? !!props.board.gallery?.length : scenes.length > 1),
)
</script>
<template>
  <q-dialog :model-value="true" @hide="emit('close')">
    <q-card @keydown.capture="historyKey($event, step)" data-help-screen="spans" class="asset-dialog">
      <div class="row items-center">
        <strong>{{ tr('imageTracks') }} · {{ tr(draft.type) }}</strong>
        <q-space /><q-btn dense round flat icon="close" v-close-popup :aria-label="tr('close')" />
      </div>
      <div class="asset-range">
        <label v-if="draft.type === 'pip'"
          >{{ tr('source') }}
          <select v-model="source" class="asset-source">
            <option v-if="!source" value="">{{ tr('paper') }}</option>
            <option
              v-if="mark?.layer.image && !board.gallery?.some((g) => g.image === mark?.layer.image)"
              :value="'image:' + mark.layer.image"
            >
              {{ tr('fileImage') }}
            </option>
            <optgroup v-if="board.gallery?.length" :label="tr('gallery')">
              <option v-for="(g, i) in board.gallery" :key="g.id" :value="'image:' + g.image">
                {{ number(i) }} · {{ g.title }}
              </option>
            </optgroup>
            <optgroup :label="tr('scenes')">
              <template v-for="(s, i) in scenes" :key="s.id">
                <option v-if="i !== owner || mark?.layer.source === s.id" :value="'scene:' + s.id">
                  {{ number(i) }} · {{ s.title || tr('untitled') }}
                </option>
              </template>
            </optgroup>
          </select>
        </label>
        <label
          >{{ tr('throughScene') }}
          <select v-model="last" class="asset-end">
            <option v-for="(s, k) in scenes.slice(owner)" :key="s.id" :value="owner + k">
              {{ number(owner + k) }} · {{ s.title || tr('untitled') }}
            </option>
          </select>
        </label>
      </div>
      <div class="row items-center q-my-md" v-if="draft.type === 'pip'">
        <q-checkbox dense v-model="behind" class="asset-behind" :label="tr('sceneInset')" />
        <q-space />
        <div class="corners">
          <button
            v-for="(_, k) in corners"
            :key="k"
            :aria-label="tr('pip') + ' ' + (k + 1)"
            :aria-pressed="corner === k"
            @click="corner = k"
          >
            <i :style="{ transform: 'rotate(' + k * 90 + 'deg)' }" />
          </button>
        </div>
      </div>
      <ImageControls class="asset-adjust" :look="draft.layer" @patch="look = { ...look, ...$event }" />
      <div class="row items-center q-mb-sm">
        <b>{{ tr('scene') }} {{ number(owner) }}–{{ number(last) }} · {{ seconds(duration) }} s</b>
        <q-space />
        <q-btn
          dense
          flat
          icon="chevron_left"
          :disable="displayed === owner"
          @click="cursor = displayed - 1"
          :aria-label="tr('earlier')"
        />
        <q-btn
          dense
          flat
          icon="chevron_right"
          :disable="displayed === last"
          @click="cursor = displayed + 1"
          :aria-label="tr('later')"
        />
      </div>
      <div class="asset-samples">
        <button
          v-for="{ s, i } of samples"
          :key="s.id"
          @click="cursor = i"
          :aria-pressed="i === displayed"
        >
          <div class="asset-preview">
            <img v-if="s.image" :src="sceneImage(s)" :style="imageStyle(s)" alt="" />
            <Overlay :marks="s.marks.filter((m) => m.type === 'pen')"
              ><LayerStack :scene="s" :scenes="scenes"
            /></Overlay>
          </div>
          <span>{{ number(i) }} · {{ s.title || tr('untitled') }}</span>
        </button>
      </div>
      <div class="row items-center q-mt-lg">
        <q-btn
          no-caps
          flat
          :label="tr('editSketch') + ' · ' + number(owner)"
          icon="o_edit"
          @click="emit('edit', valid ? draft : undefined)"
        />
        <q-btn
          v-if="mark"
          dense
          flat
          icon="delete_outline"
          class="asset-remove"
          :aria-label="tr('delete')"
          :title="tr('delete')"
          @click="emit('remove')"
        />
        <q-space /><HistoryButtons :can-undo="canUndo" :can-redo="canRedo" @step="step" />
        <q-btn no-caps flat v-close-popup :label="tr('cancel')" />
        <q-btn
          class="asset-save"
          unelevated
          color="primary"
          no-caps
          :disable="!valid"
          :label="tr('applySpan')"
          @click="emit('apply', draft)"
        />
      </div>
    </q-card>
  </q-dialog>
</template>
<style scoped>
.asset-adjust {
  margin-bottom: 14px;
}
.asset-dialog {
  width: 780px;
  max-width: 95vw;
  padding: 20px 24px;
  background: var(--paper, #fffef7);
  color: #293947;
}
strong {
  font-size: 18px;
}
.asset-range {
  display: flex;
  gap: 14px;
  margin: 18px 0;
}
.asset-range label {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
}
.asset-range select {
  display: block;
  width: 100%;
  margin-top: 5px;
  border: 1px solid #71839887;
  background: white;
  border-radius: 5px;
  padding: 8px;
  font-weight: 400;
}
.asset-samples {
  display: flex;
  gap: 8px;
  justify-content: center;
}
.asset-samples button {
  min-width: 0;
  flex: 1;
  max-width: 410px;
  border-radius: 5px;
  background: #ecebe4;
  overflow: hidden;
  border: 2px solid transparent;
}
.asset-samples button[aria-pressed='true'] {
  border-color: #128475;
}
.asset-preview {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16/9;
  background: white;
}
.asset-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.asset-samples span {
  display: block;
  padding: 5px 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 13px;
  text-align: left;
}
.corners {
  display: flex;
  gap: 7px;
}
.corners button {
  width: 32px;
  height: 24px;
  padding: 2px;
  border: 1px solid #98a2ae;
  border-radius: 4px;
}
.corners button[aria-pressed='true'] {
  background: #d7eae3;
  border-color: #20746b;
}
.corners i {
  display: block;
  width: 16px;
  height: 16px;
  margin: auto;
  position: relative;
}
.corners i:after {
  content: '';
  position: absolute;
  right: 0;
  top: 0;
  width: 10px;
  height: 7px;
  background: #166e69;
  border-radius: 1px;
}
</style>
