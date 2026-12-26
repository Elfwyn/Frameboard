<script setup lang="ts">
import ImageDialog from '@/media/images/ImageDialog.vue'
import SceneRail from './rail/SceneRail.vue'
import AssetDialog from './scenes/AssetDialog.vue'
import RhythmView from '@/playback/rhythm/RhythmView.vue'
import Handbook from '@/handbook/Handbook.vue'
import Share from '@/sharing/host/Share.vue'
import Player from '@/playback/Player.vue'
import BoardHeader from './toolbar/BoardHeader.vue'
import BoardSummary from './toolbar/BoardSummary.vue'
import SceneSheet from './sheet/SceneSheet.vue'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { isTauri } from '@tauri-apps/api/core'
import { tr } from '@/app/i18n'
import { helpTopic } from '@/handbook/help'
import { useApp, AppContext } from './useApp'
import { provide } from 'vue'

const view = useApp()
provide(AppContext, view)
const {
  hasRail,
  focus,
  liveEditor,
  board,
  play,
  conflict,
  error,
  apiChanged,
  appendConcepts,
  editor,
  apiMode,
  apiSwitching,
  stopApi,
  requested,
  jobLabels,
  approveRequest,
  transport,
  rhythmOpen,
  dropTrack,
  ready,
  refresh,
  keepLocal,
  saving,
  save,
  galleryOpen,
  add,
  scenes,
  previewScenes,
  closePreview,
  videoOpen,
  asset,
  chosenId,
  composition,
  adjusting,
  applyImage,
  editOwner,
  saveSpan,
  trackLength,
  trackLoading,
  past,
  future,
  rhythmUpdate,
  undo,
  share,
  apiPlayer,
} = view
</script>
<template>
  <div class="ribbon-space" :class="{ 'with-rail': hasRail }" @focusin="focus" @focusout="focus">
    <Share
      v-if="isTauri()"
      ref="share"
      :editor="liveEditor"
      :board="board"
      :blocked="play !== undefined || !!helpTopic"
      :warning="conflict ? tr('unsaved') : error"
      @remote-change="apiChanged"
      @append="appendConcepts([$event])"
      @discard="editor = undefined"
    />
    <button
      v-if="apiMode"
      type="button"
      class="api-active"
      data-help="localApi"
      :disabled="apiSwitching"
      @click="stopApi"
      :title="tr('apiStop')"
    >
      {{ tr('apiTitle') }} · {{ tr(apiMode === 'write' ? 'apiWrite' : 'apiRead') }} ×
    </button>
    <div v-if="requested && apiMode === 'write'" class="api-active api-offer">
      <q-btn
        dense
        flat
        no-caps
        :label="tr('apiTitle') + ' · ' + tr(jobLabels[requested.name as keyof typeof jobLabels])"
        @click="approveRequest"
      />
      <q-btn dense flat round icon="close" :aria-label="tr('cancel')" @click="requested = undefined" />
    </div>
    <Handbook @open="transport.pause()" />
    <BoardHeader />
    <main :inert="rhythmOpen" @dragover.prevent @drop.prevent="dropTrack">
      <div v-if="ribbonVisible && !ready && !error" role="status" class="notice">
        {{ tr('loading') }}
      </div>
      <div class="notice" v-if="conflict">
        {{ tr('conflict') }}
        <q-btn flat no-caps :label="tr('reload')" @click="refresh(true)" /><q-btn
          flat
          no-caps
          :label="tr('keep')"
          @click="keepLocal"
        />
      </div>
      <div class="notice" v-if="error">
        {{ error }}<q-btn flat no-caps :label="tr('retry')" @click="saving ? save() : refresh()" />
      </div>
      <template v-if="ready">
        <BoardSummary />
        <SceneSheet />
        <button v-if="!galleryOpen" class="append" :disabled="!!editor" @click="add(scenes.length)">
          <q-icon name="add" />{{ tr('addScene') }}
        </button>

        <Player
          ref="apiPlayer"
          v-if="play !== undefined"
          :board="previewScenes ? { ...board, scenes: previewScenes } : board"
          :index="play"
          :draft="!!editor"
          @close="closePreview"
        />
      </template>
    </main>
    <SceneRail
      v-if="
        hasRail && !editor && !rhythmOpen && play === undefined && !videoOpen && !asset && !helpTopic
      "
      @jump="chosenId = scenes[$event].id"
      :scenes="composition.frames"
    />
    <ImageDialog
      v-if="adjusting !== undefined"
      :index="adjusting"
      :scenes="scenes"
      @close="adjusting = undefined"
      @apply="applyImage"
    />
    <AssetDialog
      v-if="asset"
      :board="board"
      :strip="asset.strip"
      :row="asset.row"
      @close="asset = undefined"
      @edit="editOwner"
      @remove="saveSpan()"
      @apply="saveSpan"
    />
    <RhythmView
      v-if="rhythmOpen && board.track && trackLength >= 0.03 && !trackLoading"
      :board="board"
      :can-undo="!!past.length"
      :can-redo="!!future.length"
      :saving="saving"
      :failed="!!error || conflict"
      @update="rhythmUpdate"
      @undo="undo"
      @close="rhythmOpen = false"
    />
  </div>
</template>
<style scoped>
.api-active.api-offer {
  bottom: 56px;
  z-index: 6001;
}
.api-active {
  position: fixed;
  z-index: 1999;
  bottom: 6px;
  left: 50%;
  transform: translateX(-50%);
  background: #114e48;
  color: white;
  padding: 6px 12px;
  border: 1px solid white;
  border-radius: 20px;
  cursor: pointer;
  font: 600 13px/1.3 sans-serif;
}
</style>
