<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import Editor from './Editor.vue'
import Player from './Player.vue'
import Handbook from './Handbook.vue'
import { tr } from './i18n'
import { ribbonVisible } from './ribbon'
import { provideTransport } from './transport'
import {
  clone,
  images,
  prepareFilter,
  sceneImages,
  setMediaRoot,
  mediaRoot,
  type Board,
  type Scene,
} from './model'
import { compose } from './spans'
import { uuid } from './identity'
import type { Action, Draft, History, Receipt, Request, Update } from './sharedDraft'

// The fragment is never part of an HTTP request or Referer.
const token = location.hash.slice(1)
if (token) {
  sessionStorage.setItem('link', token)
  history.replaceState(null, '', location.pathname)
}
const secret = token || sessionStorage.getItem('link')
const editor = shallowRef<InstanceType<typeof Editor>>()
const board = shallowRef<Board>({ title: '', scenes: [], offset: 0 })
const draft = ref<Scene>()
const linked = shallowRef<Draft['linked']>()
const permissions = ref<History>({ undo: false, redo: false })
const index = computed(() => board.value.scenes.findIndex((s) => s.id === draft.value?.id))
const strips = computed(() => compose(board.value.scenes).strips[index.value])
const preview = shallowRef<Scene[]>()
provideTransport(
  board,
  computed(() => !!preview.value),
)
if (!localStorage.getItem('frameboard-ribbon')) ribbonVisible.value = true
const online = ref(false),
  conflict = ref(false),
  pending = ref(false)
const warning = ref(''),
  session = ref(-1)
let socket: WebSocket
let retry = 0,
  watchdog = 0,
  rev = -1
let context: Board | undefined
let latest: Update
const generation = ref(0),
  locked = ref(false)
let upload: { resolve: (name: string) => void; reject: () => void } | undefined
const queue: Request[] = []
let sent = false
function flush() {
  locked.value = queue.some((r) => r.action !== 'edit' && r.action !== 'import')
  pending.value = !!queue.length
  if (!online.value || conflict.value || sent || !queue.length || socket.readyState !== WebSocket.OPEN)
    return
  const head = queue[0]
  head.rev = rev
  sent = true
  socket.send(JSON.stringify(head))
}
function change() {
  if (!editor.value) return
  queue.push({ id: uuid(), action: 'edit', draft: editor.value.snapshot(), rev })
  flush()
}
function action(action: Action) {
  if (queue.some((r) => r.action !== 'edit')) return
  queue.push({ id: uuid(), action, rev })
  flush()
}
function importImage(url: string, title: string) {
  return new Promise<string>((resolve, reject) => {
    upload = { resolve, reject: () => reject(Error(tr('badImage'))) }
    queue.push({ id: uuid(), action: 'import', url, title, rev })
    flush()
  })
}
function conflictDetected() {
  conflict.value = true
  upload?.reject()
  upload = undefined
}
function adopt(state: Update, reset = false) {
  const fresh = reset || session.value !== state.session
  rev = state.rev
  session.value = state.session
  if (!state.board || !state.draft || !state.history) {
    preview.value = undefined
    draft.value = undefined
    board.value = { title: '', scenes: [], offset: 0 }
    return
  }
  board.value = state.board
  permissions.value = state.history
  const value = clone(state.draft)
  if (fresh || !editor.value) {
    preview.value = undefined
    generation.value++
    draft.value = value.scene
    linked.value = value.linked
  } else editor.value.accept(value)
}
function resolve(useBrowser: boolean) {
  const value = editor.value?.snapshot()
  queue.length = 0
  sent = false
  locked.value = pending.value = conflict.value = false
  if (useBrowser && value && session.value === latest.session && latest.draft) {
    rev = latest.rev
    queue.push({ id: uuid(), action: 'edit', draft: value, rev })
    flush()
  } else adopt(latest, true)
}
function update(state: Update) {
  state.board = context
  latest = state
  online.value = true
  warning.value = state.warning || ''
  const { board: b, draft: d } = state
  if (b && d) {
    const scenes = [...b.scenes, d.scene, ...Object.values(d.linked)]
    for (const name of sceneImages({ ...b, scenes })) images[name] = mediaRoot + 'image/' + name
    for (const s of scenes)
      if (s.filter) void prepareFilter(s.image, s.filter).catch(() => (warning.value = tr('badImage')))
  }
  if (conflict.value) return
  const head = queue[0]
  if (head && state.rejected === head.id) {
    conflictDetected()
    return
  }
  if (head && state.ack === head.id) {
    queue.shift()
    sent = false
    rev = state.rev
    if (head.action === 'edit' || head.action === 'import') {
      if (b) board.value = b
      if (state.history) permissions.value = state.history
      if (state.imported) {
        upload?.resolve(state.imported)
        upload = undefined
      }
    } else adopt(state)
    flush()
    return
  }
  if (rev === state.rev) {
    if (b) board.value = b
    flush()
    return
  }
  if (head || editor.value?.busy()) {
    conflictDetected()
    return
  }
  adopt(state)
}
function connect() {
  if (!secret) return
  socket = new WebSocket('ws://' + location.host + '/ws')
  const alive = () => {
    clearTimeout(watchdog)
    watchdog = window.setTimeout(() => socket.close(), 25000)
  }
  alive()
  socket.onopen = () => socket.send(secret)
  socket.onmessage = ({ data }) => {
    alive()
    const msg = JSON.parse(data)
    if (msg.media) setMediaRoot(msg.media)
    else if ('context' in msg) context = msg.context ?? undefined
    else if (typeof msg.rev === 'number') {
      update(msg)
      const peer = socket
      // Confirm a mounted editor with its actual context and draft. A transport
      // handshake or an empty waiting screen is not a successful exchange.
      if (msg.receipt && msg.draft && context && msg.history) {
        void nextTick(() => {
          if (
            peer === socket &&
            peer.readyState === WebSocket.OPEN &&
            editor.value &&
            !conflict.value &&
            session.value === msg.session &&
            rev === msg.rev
          )
            peer.send(JSON.stringify({ action: 'received', receipt: msg.receipt } satisfies Receipt))
        })
      }
    }
  }
  socket.onclose = () => {
    clearTimeout(watchdog)
    online.value = false
    sent = false
    retry = window.setTimeout(connect, 2500)
  }
}
function protect(e: BeforeUnloadEvent) {
  if (queue.length || conflict.value) {
    e.preventDefault()
    e.returnValue = true
  }
}
onMounted(() => {
  connect()
  window.addEventListener('beforeunload', protect)
})
onUnmounted(() => {
  window.removeEventListener('beforeunload', protect)
  clearTimeout(retry)
  clearTimeout(watchdog)
  if (socket) {
    socket.onclose = null
    socket.close()
  }
})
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
            v-if="latest.session === session && latest.draft"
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
