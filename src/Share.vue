<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { Channel, invoke } from '@tauri-apps/api/core'
import QRCode from 'qrcode'
import LanSettings from './LanSettings.vue'
import { lanPort } from './lanPort'
import { Notify } from 'quasar'
import type Editor from './Editor.vue'
import { addImage, clone, prepareFilter, sceneImages, type Board, type Concept } from './model'
import { visual, visualDraft, checkEdit, type Receipt, type Request, type Update } from './sharedDraft'
import { tr, errorText } from './i18n'

const props = defineProps<{
  board: Board
  editor?: InstanceType<typeof Editor>
  blocked: boolean
  warning: string
}>()
const emit = defineEmits<{ remoteChange: []; append: [concept: Concept]; discard: [] }>()
const preferences = ref<InstanceType<typeof LanSettings>>()
const activePort = computed(() => (url.value ? new URL(url.value).port : ''))
const startError = ref('')
watch(lanPort, () => {
  startError.value = ''
})
const url = ref(''),
  qr = ref(''),
  expanded = ref(false),
  tab = ref<HTMLButtonElement>(),
  content = ref<HTMLElement>(),
  starting = ref(false)
let rev = 0,
  session = 0
let current: Update = { rev, session }
let closing: string | undefined
let contextChanged = true
let receipt: string | undefined
let writes = Promise.resolve()
function publish(reply: Partial<Update> = {}) {
  if (!url.value) return
  const token = url.value.split('#')[1]
  const { board, draft, ...meta } = current
  const images =
    board && draft
      ? [
          ...sceneImages({
            ...board,
            scenes: [...board.scenes, draft.scene, ...Object.values(draft.linked)],
          }),
        ]
      : []
  // Only refresh the preview context on opening an editor or importing art.
  const context = contextChanged ? JSON.stringify({ context: board ?? null }) : null
  contextChanged = false
  const json = JSON.stringify({
    ...meta,
    receipt: draft && receipt,
    draft: draft && visualDraft(draft),
    warning: props.warning ? tr('unsaved') : '',
    ...reply,
  })
  // Serialize IPC calls too. A large snapshot must never arrive after a newer one.
  writes = writes
    .then(() =>
      invoke<void>('publish_share', { token, context, json, images, audio: board?.track?.file }),
    )
    .catch(fail)
}
function changed(ack?: string) {
  if (!url.value) return
  const editor = props.editor
  const previous = current.board
  current = { rev: ++rev, session }
  if (editor) {
    current.history = { undo: editor.canUndo, redo: editor.canRedo }
    current.draft = editor.snapshot()
    const { scenes, offset, title, track, gallery } = props.board
    current.board =
      !contextChanged && previous
        ? previous
        : clone({
            scenes: scenes.map(visual),
            offset,
            title,
            track,
            gallery: gallery?.map(({ id, title, image }) => ({ id, title, image })),
          })
  }
  publish({ ack })
}
watch(
  () => props.editor,
  () => {
    session++
    if (!props.editor && !url.value) expanded.value = false
    contextChanged = true
    changed(closing)
    closing = undefined
  },
)
watch(
  () => props.warning,
  () => publish(),
)
watch(() => props.board, stop)

async function receive(raw: string, link: string) {
  if (link !== url.value) return
  let id = ''
  try {
    const req: Request | Receipt = JSON.parse(raw)
    if (req.action === 'received') {
      if (receipt && receipt === req.receipt) {
        receipt = undefined
        collapse()
      }
      return
    }
    if (typeof req.id !== 'string' || !/^[a-f0-9-]{36}$/.test(req.id)) return
    id = req.id
    const editor = props.editor
    const stale = () => {
      return (
        url.value !== link ||
        req.rev !== rev ||
        props.editor !== editor ||
        props.blocked ||
        editor?.busy()
      )
    }
    if (!editor || !current.draft || stale()) throw Error()
    switch (req.action) {
      case 'edit': {
        const draft = checkEdit(current.draft, req.draft, props.board)
        if (draft.scene.filter) await prepareFilter(draft.scene.image, draft.scene.filter)
        if (stale()) throw Error()
        editor.accept(draft)
        break
      }
      case 'import': {
        if (
          typeof req.url !== 'string' ||
          req.url.length > 26_666_700 ||
          typeof req.title !== 'string' ||
          !/^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)/.test(req.url)
        )
          throw Error()
        const img = new Image()
        img.src = req.url
        await img.decode()
        if (stale()) throw Error()
        const image = await addImage(req.url)
        if (link !== url.value || editor !== props.editor || !current.board) throw Error()
        const item = { image, title: req.title.slice(0, 160), id: crypto.randomUUID() }
        emit('append', item)
        ;(current.board.gallery ??= []).push(item)
        contextChanged = true
        publish({ ack: id, imported: image })
        return
      }
      case 'undo':
      case 'redo':
        editor.step(req.action === 'redo')
        break
      case 'save':
        closing = id
        editor.save()
        return
      case 'discard':
        closing = id
        emit('discard')
        return
      default:
        throw Error()
    }
    emit('remoteChange')
    await nextTick()
    changed(id)
  } catch {
    if (link === url.value && id) publish({ rejected: id })
  }
}
function fail(e: unknown) {
  stop()
  Notify.create({ type: 'negative', message: errorText(e) })
}
const addresses = ref<string[]>([])
const address = ref('')
function collapse() {
  if (content.value?.contains(document.activeElement)) tab.value?.focus({ preventScroll: true })
  expanded.value = false
}
async function toggle() {
  if (expanded.value) {
    // When the user takes over, never retract a manually reopened drawer.
    receipt = undefined
    collapse()
    return
  }
  expanded.value = true
  if (content.value) content.value.scrollTop = 0
  if (!url.value) {
    address.value = ''
    try {
      addresses.value = await invoke<string[]>('share_addresses')
      address.value = addresses.value[0]
    } catch (e) {
      fail(e)
      return
    }
  }
}
async function start() {
  if (!address.value || !props.editor || starting.value) return
  if (props.editor.busy()) {
    Notify.create({ message: tr('lanBusy') })
    return
  }
  starting.value = true
  startError.value = ''
  const port = lanPort.value
  try {
    const incoming = new Channel<string>()
    let requests = Promise.resolve()
    const editor = props.editor
    const link = await invoke<string>('start_share', { incoming, ip: address.value, port })
    contextChanged = true
    receipt = crypto.randomUUID()
    url.value = link
    expanded.value = true
    if (content.value) content.value.scrollTop = 0
    if (editor !== props.editor) {
      stop()
      return
    }
    incoming.onmessage = (raw) => {
      requests = requests.then(() => receive(raw, link))
    }
    changed()
    const image = await QRCode.toDataURL(link, { width: 480, margin: 4 })
    if (url.value === link) qr.value = image
  } catch (e) {
    if (e === 'ERR:lanPortUnavailable')
      startError.value = tr('lanPortUnavailable', { port: String(port) })
    else fail(e)
  } finally {
    starting.value = false
  }
}
function revealCode() {
  if (expanded.value) content.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function stop() {
  collapse()
  receipt = undefined
  if (!url.value) return
  url.value = qr.value = ''
  current = { rev: ++rev, session }
  void invoke('stop_share')
}
onUnmounted(stop)
function settings() {
  preferences.value?.open()
}
defineExpose({ changed, settings })
</script>
<template>
  <LanSettings ref="preferences" :active="activePort" />
  <Teleport v-if="editor || url" :to="editor ? '.editor' : 'body'" :key="editor ? 'editor' : 'waiting'">
    <aside
      class="lan-drawer"
      :class="{ expanded, waiting: !editor }"
      :aria-label="tr('lanTitle')"
      @keydown.stop
      @keydown.esc.prevent="expanded && toggle()"
      @paste.stop
    >
      <button
        ref="tab"
        class="lan-tab"
        :class="url ? 'lan-indicator' : 'open-share'"
        :aria-expanded="expanded"
        aria-controls="lan-panel"
        :title="tr('lanTitle')"
        @click="toggle"
      >
        <q-icon :name="url ? 'wifi' : 'tablet_mac'" size="21px" />
        <span>{{ url ? tr('lanActive') : 'LAN' }}</span>
        <q-icon :name="expanded ? 'chevron_left' : 'chevron_right'" size="18px" />
      </button>
      <section ref="content" class="lan-card" id="lan-panel" :inert="!expanded">
        <div class="row items-center">
          <strong>{{ tr('lanTitle') }}</strong>
          <q-space /><q-btn flat round icon="close" :aria-label="tr('close')" @click="toggle" />
        </div>
        <template v-if="url">
          <img v-if="qr" :src="qr" alt="QR" @load="revealCode" />
          <textarea
            readonly
            rows="3"
            aria-label="URL"
            :value="url"
            @click="($event.target as HTMLTextAreaElement).select()"
          />
          <p>{{ tr('lanScan') }}</p>
        </template>
        <template v-else>
          <p>{{ tr('lanHint') }}</p>
          <label v-if="addresses.length > 1">
            IPv4
            <select v-model="address">
              <option v-for="ip in addresses" :key="ip">{{ ip }}</option>
            </select>
          </label>
        </template>
        <p v-if="startError" class="lan-start-error text-negative" role="alert">{{ startError }}</p>
        <q-card-actions align="between">
          <q-btn
            flat
            dense
            no-caps
            icon="settings"
            class="open-settings"
            :disable="starting"
            :title="tr('settings')"
            :aria-label="tr('settings')"
            :label="'TCP ' + (activePort || lanPort)"
            @click="settings"
          />
          <q-btn
            v-if="url"
            class="stop-share"
            no-caps
            color="negative"
            icon="wifi_off"
            :label="tr('lanStop')"
            @click="stop"
          />
          <q-btn
            v-else
            class="start-share"
            no-caps
            color="teal-9"
            icon="wifi"
            :disable="!address"
            :loading="starting"
            :label="tr('lanStart')"
            @click="start"
          />
        </q-card-actions>
      </section>
    </aside>
  </Teleport>
</template>
<style scoped>
.lan-drawer {
  container-type: size;
  --panel-width: min(358px, 100% - 88px, 100vw - 96px);
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 48px;
  width: 100%;
  z-index: 2;
  pointer-events: none;
  display: flex;
  align-items: center;
  transform: translateX(calc(-1 * var(--panel-width)));
  transition: transform 220ms ease;
}
.lan-drawer.waiting {
  position: fixed;
  top: var(--ribbon-height, 100px);
  bottom: 12px;
  z-index: 8;
}
.lan-drawer.expanded {
  transform: none;
}
.lan-card,
.lan-tab {
  pointer-events: auto;
  border: 1px solid #196859;
  border-left: none;
  border-radius: 0 9px 9px 0;
}
.lan-tab {
  order: 1;
  background: #dbeae7;
  color: #15574e;
  display: flex;
  align-items: center;
  padding: 10px 0;
  width: 36px;
  max-height: 100%;
  gap: 6px;
  font: 600 14px/1.3 var(--mono);
  writing-mode: vertical-rl;
  touch-action: manipulation;
  cursor: pointer;
}
.lan-tab span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lan-tab .q-icon {
  writing-mode: horizontal-tb;
}
.lan-tab:hover,
.lan-indicator {
  background: #196859;
  color: white;
}
.lan-card {
  width: var(--panel-width);
  padding: 6px 16px 10px;
  background: var(--paper, #fffdf6);
  color: #33332e;
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  font: 14px/1.45 var(--sans, sans-serif);
  white-space: normal;
  visibility: hidden;
  transition: visibility 0s 220ms;
}
.expanded .lan-card {
  visibility: visible;
  transition-delay: 0s;
  box-shadow: 4px 4px 13px #32291226;
}
.lan-card strong {
  font-size: 17px;
}
.lan-card p {
  margin: 6px 0;
}
.lan-card img {
  display: block;
  width: min(220px, 100%);
  width: clamp(140px, 100cqh - 55px, 220px);
  margin: 0 auto 6px;
}
.lan-card textarea {
  word-break: break-all;
  resize: none;
  width: 100%;
  padding: 6px;
  border: 1px solid #aeb9b6;
  font: 13px var(--mono);
}
.lan-card .q-card__actions {
  padding: 4px 0;
}
@media (pointer: coarse) {
  .lan-tab {
    width: 44px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lan-drawer,
  .lan-card {
    transition: none;
  }
}
</style>
