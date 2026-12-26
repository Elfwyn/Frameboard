<script setup lang="ts">
import { tr } from '@/app/i18n'
import { ref } from 'vue'
import { stamp } from '@/project/timeline/time'
import { useTransport } from '@/playback/transport'

defineProps<{ label: string; visible: boolean }>()
defineEmits(['replace', 'remove', 'reveal', 'rhythm'])
const { time, playing, length, total, loading, failure, seek, pause, play, toggle } = useTransport()
const resume = ref(false)
/**
 * Seek along the soundtrack using the current pointer.
 * @param e - Originating user interface event.
 * @returns Nothing.
 */
function scrub(e: Event) {
  if (playing.value) {
    pause()
    resume.value = true
  }
  seek(Number((e.target as HTMLInputElement).value))
}
/**
 * End the soundtrack scrub gesture.
 * @returns Nothing.
 */
function release() {
  if (resume.value) void play()
  resume.value = false
}
</script>
<template>
  <aside class="trackbar" data-help="music">
    <button
      class="listen"
      :disabled="loading || !!failure"
      :aria-label="playing ? tr('pauseMusic') : tr('playMusic')"
      :title="tr('spaceHint')"
      @click="toggle"
    >
      <q-icon :name="playing ? 'pause' : 'play_arrow'" />
    </button>
    <button class="name" :title="label + ' · ' + stamp(length)" @click="$emit('reveal')">
      <q-icon name="music_note" /><span>{{ label }}</span>
    </button>
    <template v-if="failure || loading"
      ><span class="track-info">{{ loading ? tr('trackLoading') : failure }}</span></template
    >
    <template v-else>
      <span class="counter-time">{{ stamp(time) }}</span>
      <input
        type="range"
        min="0"
        :max="total"
        step="0.01"
        :value="time"
        :aria-label="tr('position')"
        @keydown.space.stop.prevent="toggle"
        @input="scrub"
        @change="release"
      />
      <span class="length" :title="tr('trackLength') + ' ' + stamp(length)">{{ stamp(total) }}</span>
    </template>
    <button
      data-help="rhythm"
      class="open-rhythm"
      :disabled="loading || !!failure || length < 0.03"
      @click="$emit('rhythm')"
    >
      <q-icon name="graphic_eq" /> {{ tr('rhythm') }}
    </button>
    <q-btn flat round dense icon="more_horiz" :aria-label="tr('manageTrack')">
      <q-menu
        ><q-list>
          <q-item v-if="!visible" clickable v-close-popup @click="$emit('reveal')">{{
            tr('showTrack')
          }}</q-item>
          <q-item clickable v-close-popup @click="$emit('replace')">{{ tr('replaceTrack') }}</q-item>
          <q-item clickable v-close-popup @click="seek(0)">{{ tr('rewind') }}</q-item>
          <q-item clickable v-close-popup class="text-primary" @click="$emit('remove')">{{
            tr('removeTrack')
          }}</q-item>
        </q-list></q-menu
      >
    </q-btn>
  </aside>
</template>
<style scoped>
.trackbar {
  position: sticky;
  top: var(--ribbon-height);
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 4px 5px;
  background: var(--paper) url(/grain.svg);
  border: 1px solid var(--rule);
  border-bottom: 0;
  font: 12px var(--mono);
  box-shadow: 0 1px var(--rule);
}
.trackbar .open-rhythm {
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 6px;
  padding: 3px 8px;
  min-height: 30px;
  font:
    550 13px 'Inter Variable',
    sans-serif;
  color: #086b60;
  background: #dcece6;
  white-space: nowrap;
}
.listen,
.name {
  display: flex;
  align-items: center;
}
.listen {
  font-size: 24px;
  color: var(--red);
}
.name {
  gap: 6px;
  max-width: 29%;
  font-weight: 500;
  min-width: 0;
}
.name span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.name .q-icon {
  font-size: 17px;
}
.counter-time {
  color: var(--red);
  width: 8.5ch;
  text-align: right;
}
.track-info,
input {
  flex: 1;
  min-width: 0;
}
input {
  cursor: pointer;
  accent-color: var(--red);
  height: 4px;
}
@media (max-width: 700px) {
  .trackbar {
    gap: 7px;
  }
  .name {
    max-width: 19%;
  }
  .length {
    display: none;
  }
  .trackbar {
    font-size: 11px;
  }
}
</style>
