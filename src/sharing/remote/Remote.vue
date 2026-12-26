<script setup lang="ts">
import Editor from '@/editor/Editor.vue'
import Player from '@/playback/Player.vue'
import Handbook from '@/handbook/Handbook.vue'
import { tr } from '@/app/i18n'
import { useRemote } from './useRemote'

const view = useRemote()
const {
  locked,
  online,
  pending,
  draft,
  board,
  warning,
  index,
  generation,
  linked,
  permissions,
  importImage,
  strips,
  preview,
  conflict,
  change,
  action,
  connection,
  session,
  resolve,
  editor,
} = view
</script>
<template>
  <div class="remote ribbon-space" :class="{ locked }">
    <Handbook />
    <div class="sheet">
      <div class="connection" role="status">
        <q-icon :name="!online ? 'wifi_off' : pending ? 'sync' : 'wifi'" size="18px" />
        <b>Frameboard</b> ·
        {{ !online ? tr('lanOffline') : pending ? tr('lanSync') : draft ? board.title : tr('lanWait') }}
        <strong v-if="warning">{{ warning }}</strong>
      </div>
      <Editor
        v-if="draft && index >= 0"
        :key="generation"
        ref="editor"
        v-model:draft="draft"
        :initial-linked="linked"
        :remote="permissions"
        :upload-image="importImage"
        :scene="board.scenes[index]"
        :scenes="board.scenes"
        :gallery="board.gallery || []"
        :strips="strips"
        :previewing="!!preview || !online || conflict || locked"
        @preview="preview = $event"
        @changed="change"
        @action="action"
        @close="action('discard')"
      />
    </div>
    <Player
      v-if="preview"
      :board="{ ...board, scenes: preview }"
      :index="index"
      draft
      @close="preview = undefined"
    />
    <q-dialog persistent :model-value="conflict || !online">
      <q-card class="sync-dialog">
        <q-card-section
          ><q-icon :name="conflict ? 'sync_problem' : 'wifi_off'" size="26px" />
          {{ tr(!online ? 'lanOffline' : 'lanConflict') }}</q-card-section
        >
        <q-card-actions v-if="online" align="right">
          <q-btn
            v-if="connection.latest?.session === session && connection.latest?.draft"
            flat
            no-caps
            :label="tr('lanReplace')"
            @click="resolve(true)"
          />
          <q-btn color="teal-9" no-caps :label="tr('lanAccept')" @click="resolve(false)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>
<style>
.remote {
  min-height: 100dvh;
  background: var(--paper) url(/grain.svg);
}
body:has(.remote.locked) .app-ribbon {
  pointer-events: none;
}
.remote .sheet {
  overflow: visible;
}
.connection {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 34px;
  background: #e4efe9;
  color: #17554c;
  font-size: 13px;
}
.connection strong {
  color: #ae3a32;
}
.sync-dialog {
  max-width: min(440px, 92vw);
  font-size: 16px;
  padding: 12px;
}
.remote .drawing {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
}
@media (pointer: coarse) {
  .remote .editor footer button,
  .remote .layer-panel button,
  .app-ribbon button {
    min-height: 36px;
    min-width: 36px;
  }
  .remote .editor footer .legend {
    display: none;
  }
  .remote .editor footer {
    justify-content: center;
  }
  .remote .caption {
    margin-right: auto;
  }
}
</style>
