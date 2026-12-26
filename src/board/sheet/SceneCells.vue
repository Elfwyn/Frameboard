<script setup lang="ts">
import TrackCell from './TrackCell.vue'
import Field from './Field.vue'
import { tr, term } from '@/app/i18n'
import { type Scene } from '@/project/model'
import { durationText } from '@/project/timeline/time'
import { motion, transitions } from '@/project/timeline/motion'
import { inject } from 'vue'
import { AppContext } from '../useApp'

defineProps<{ s: Scene; i: number }>()
const {
  active,
  board,
  timing,
  play,
  focused,
  rhythmOpen,
  audioInput,
  edit,
  shots,
  openEditor,
  shown,
  duration,
} = inject(AppContext)!
</script>
<template>
  <div
    v-for="key in active"
    :key="key"
    class="cell"
    :data-help="key === 'track' || key === 'lyrics' ? 'music' : 'notes'"
    :class="key"
    :data-label="tr(key)"
  >
    <template v-if="key === 'track'">
      <TrackCell
        v-if="board.track"
        :start="timing.shots[i].start"
        :end="timing.shots[i].end"
        :row="i"
        :markers="board.track?.markers"
        :follow="play === undefined && !focused && !rhythmOpen"
      />
      <button v-else-if="i === 0" class="load-track" @click="audioInput?.click()">
        <q-icon name="o_audiotrack" />{{ tr('loadAudio') }}
      </button>
    </template>
    <template v-else-if="key === 'action'">
      <Field
        class="scene-title"
        :value="s.title"
        :label="tr('sceneTitle')"
        @update="edit(s, 'title', $event)"
      />
      <Field
        :value="s.action"
        :label="tr('description')"
        :placeholder="tr('describe')"
        @update="edit(s, 'action', $event)"
      />
    </template>
    <template v-else-if="key === 'direction'">
      <button class="tag shot">
        {{ term(s.shot) || tr('shot')
        }}<q-menu
          ><q-list
            ><q-item v-for="shot in shots" clickable v-close-popup @click="edit(s, 'shot', shot)">{{
              term(shot)
            }}</q-item></q-list
          ></q-menu
        >
      </button>
      <button class="tag cam" :title="tr('editMotion')" @click="openEditor(s)">
        {{ term(motion(s.marks)) }}
      </button>
      <Field
        :value="s.direction"
        :label="tr('directionNotes')"
        :placeholder="tr('directionHint')"
        @update="edit(s, 'direction', $event)"
      />
    </template>
    <template v-else-if="key === 'sound'">
      <div class="audio">
        <q-icon name="o_volume_up" /><Field
          :value="s.sound"
          :label="tr('sounds')"
          @update="edit(s, 'sound', $event)"
        />
      </div>
      <div class="audio" v-if="!shown.includes('music')">
        <q-icon name="o_music_note" /><Field
          :value="s.music"
          :label="tr('musicLabel')"
          @update="edit(s, 'music', $event)"
        />
      </div>
      <div class="audio" v-if="!shown.includes('dialogue')">
        <q-icon name="o_chat_bubble_outline" /><Field
          :value="s.dialogue"
          :label="tr('dialogue')"
          :placeholder="tr('dialogueHint')"
          @update="edit(s, 'dialogue', $event)"
        />
      </div>
    </template>
    <Field
      v-else
      :value="s[key]"
      :label="tr(key)"
      :placeholder="tr(key) + ' …'"
      @update="edit(s, key, $event)"
    />
  </div>
  <div class="timing">
    <label data-help="times" class="seconds"
      ><input
        :style="{ width: Math.max(1, String(s.duration).length * 0.58) + 'em' }"
        inputmode="decimal"
        :aria-label="tr('seconds')"
        :value="durationText(s.duration)"
        @change="duration(s, $event)"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
      />
      s</label
    >
    <button data-help="transition" class="transition" :title="tr('endTransition')">
      {{ term(s.transition) }}
      <q-menu
        ><q-list data-help-panel="transition"
          ><q-item v-for="t in transitions" clickable v-close-popup @click="edit(s, 'transition', t)">{{
            term(t)
          }}</q-item></q-list
        ></q-menu
      >
    </button>
  </div>
</template>
