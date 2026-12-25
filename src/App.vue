<script setup lang="ts">
import Ribbon from './Ribbon.vue'
import Cmd from './RibbonButton.vue'
import { ribbonVisible, toggleRibbon } from './ribbon'
import RibbonToggle from './RibbonToggle.vue'
import { Channel, invoke, isTauri } from '@tauri-apps/api/core'
import ImageDialog from './ImageDialog.vue'
import SceneRail from './SceneRail.vue'
import AssetDialog from './AssetDialog.vue'
import StripMenu from './StripMenu.vue'
import { useStripDrag } from './stripDrag'
import { compose, resizeStrip, type Strip } from './spans'
import type { LayerMark } from './effects'
import { cutPlan } from './cutPlan'
import { imageStyle } from './imageLook'
import { tr, term, errorText, languages, language, selectLanguage } from './i18n'
import { computed, ref, shallowRef, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useQuasar, type QMenu } from 'quasar'
import {
  type Scene,
  type Board,
  images,
  sceneImages,
  sceneImage,
  replaceBackground,
  loadImages,
  number,
  empty,
  clone,
  parse,
  addImage,
  download,
  call,
} from './model'
import { audioAccept, audioExtension } from './audioFormats'
import RhythmView from './RhythmView.vue'
import TrackCell from './TrackCell.vue'
import TrackBar from './TrackBar.vue'
import { provideTransport, storeAudio } from './transport'
import { durationText, seconds, stamp, readSeconds } from './time'
import { columns, defaults, type Column } from './columns'
import ColumnMenu from './ColumnMenu.vue'
import { motion, transitions } from './motion'
import { useWorkspace } from './workspace'
import Field from './Field.vue'
import Overlay from './Overlay.vue'
import Gallery from './Gallery.vue'
import { type Concept, dataUrl } from './model'
import { renderFrame } from './renderFrame'
import LayerStack from './LayerStack.vue'
import Handbook from './Handbook.vue'
import { helpTopic } from './help'
import Options from './Options.vue'
import { projectBlob } from './apiWork'
import { duplicateScene, removeScene, removeCard } from './boardActions'
import type { Args } from './apiEdits'
import { useLocalApi } from './localApi'
import Share from './Share.vue'
import Editor from './Editor.vue'
import Player from './Player.vue'
const liveEditor = shallowRef<InstanceType<typeof Editor>>()
const share = ref<InstanceType<typeof Share>>()
function openEditor(scene: Scene) {
  transport.pause()
  chosenId.value = scene.id
  editor.value = clone(scene)
  for (const m of editor.value.marks) m.id ??= crypto.randomUUID()
  nextTick(() => {
    const row = document.getElementById('row-' + scene.id)
    row?.scrollIntoView({ block: 'start', inline: 'start', behavior: 'instant' })
  })
}
const menus = new Map<string, QMenu>()
const $q = useQuasar()
const editor = ref<Scene>(),
  play = ref<number>(),
  focused = ref(false),
  exporting = ref(false),
  importing = ref(false)
const adjusting = ref<number>()
const asset = shallowRef<{ strip: Strip; row: number }>()
const stripsEnabled = ref(localStorage.getItem('frameboard-image-tracks') !== 'off')
const showStrips = computed(() => stripsEnabled.value && composition.value.spanning)
const contextSlot = ref<number>()
function sceneMenu(id: string, event: Event) {
  contextSlot.value = undefined
  menus.get(id)?.show(event)
}
function adjustImage(index: number) {
  transport.pause()
  adjusting.value = index
}
function applyImage(scene: Scene) {
  updateScene(scene)
  adjusting.value = undefined
}
function stripContext(e: Event) {
  const slot = (e.target as HTMLElement)?.closest<HTMLElement>('.asset-bar')?.dataset.slot
  contextSlot.value = slot === undefined ? undefined : Number(slot)
}
function resizeBar(bar: Strip, start: number, end: number) {
  if (start === bar.owner && end === bar.last) return
  transport.pause()
  checkpoint()
  resizeStrip(scenes.value, bar, start, end)
  if (!stripsEnabled.value) toggleStrips()
}
const stripDrag = useStripDrag(resizeBar)
const selection = stripDrag.range

function toggleStrips() {
  stripsEnabled.value = !stripsEnabled.value
  localStorage.setItem('frameboard-image-tracks', stripsEnabled.value ? 'on' : 'off')
}
const imageTitles = computed(() => new Map(board.value.gallery?.map((g) => [g.image, g.title])))
function stripLabel(bar: Strip) {
  const name = bar.mark?.layer.name || imageTitles.value.get(bar.image) || scenes.value[bar.owner].title
  return [
    bar.mark ? tr('editSpan') : tr('newInset'),
    name,
    number(bar.owner) + (bar.last !== bar.owner ? '–' + number(bar.last) : ''),
  ]
    .filter(Boolean)
    .join(' · ')
}
function stripColor(image: string) {
  let hash = 0
  for (const c of image) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0
  return 'hsl(' + Math.abs(hash % 360) + ' 56% 40%)'
}
function selectStrip(strip: Strip, row: number) {
  transport.pause()
  if (strip.mark?.type === 'mask' || strip.mark?.layer.locked) openEditor(scenes.value[strip.owner])
  else asset.value = { strip, row }
}
function replaceSpan(value?: LayerMark) {
  const { owner, mark } = asset.value!.strip
  const scene = scenes.value[owner]
  const marks = scene.marks.slice()
  if (mark) marks.splice(marks.indexOf(mark), 1, ...(value ? [value] : []))
  else if (value) marks.push(value)
  asset.value = undefined
  return { ...scene, marks }
}
function saveSpan(value?: LayerMark) {
  updateScene(replaceSpan(value))
}
function editOwner(value?: LayerMark) {
  openEditor(replaceSpan(value))
}
const musicBusy = ref(false)
const rhythmOpen = ref(false)
function rhythmUpdate(updated: Board) {
  checkpoint()
  board.value = updated
}
const galleryOpen = ref(false)
const gallery = ref<InstanceType<typeof Gallery>>()
const concept = computed(() => gallery.value?.chosen)
const videoOpen = ref(false)
const busy = computed(
  () =>
    !!selection.value ||
    !!helpTopic.value ||
    adjusting.value !== undefined ||
    !!asset.value ||
    rhythmOpen.value ||
    videoOpen.value ||
    musicBusy.value ||
    !!editor.value ||
    play.value !== undefined ||
    focused.value ||
    importing.value ||
    exporting.value,
)
const {
  board,
  ready,
  checkpoint,
  undo,
  past,
  future,
  historyEnd,
  saving,
  conflict,
  error,
  refresh,
  save,
  keepLocal,
  diskCurrent,
  saved,
} = useWorkspace(busy)
const saveState = computed(() => {
  if (editor.value) return { icon: 'edit', label: tr('inProgress') }
  if (error.value || conflict.value)
    return { icon: 'o_error_outline', label: tr('unsaved'), warning: true }
  if (!ready.value || saving.value)
    return { icon: 'sync', label: tr(ready.value ? 'saving' : 'loading') }
  return { icon: 'done', label: tr('saved') }
})
const scenes = computed(() => board.value.scenes)
const chosenId = ref('')
const chosenIndex = computed(() =>
  Math.max(
    0,
    scenes.value.findIndex((s) => s.id === chosenId.value),
  ),
)
const chosen = computed(() => scenes.value[chosenIndex.value])
function chooseRow(id: string) {
  chosenId.value = id
  document.getElementById('row-' + id)?.scrollIntoView({ block: 'center', inline: 'nearest' })
}
const previewScenes = shallowRef<Scene[]>()
function previewDraft(index: number, rows: Scene[]) {
  previewScenes.value = rows
  play.value = index
}
function closePreview() {
  play.value = undefined
  previewScenes.value = undefined
}
const hasRail = computed(() => ready.value && scenes.value.length > 0 && !galleryOpen.value)
const composition = computed(() => compose(scenes.value))
const transport = provideTransport(
  board,
  computed(() => play.value !== undefined),
)
const { timing, loading: trackLoading, length: trackLength, playing, index: activeShot } = transport
watch([trackLoading, playing], () => {
  musicBusy.value = trackLoading.value || playing.value
})
watch(
  () => board.value.track?.file,
  () => {
    rhythmOpen.value = false
  },
)
// An explicit launch request applies to the first board only.
watch(
  ready,
  async () => {
    const track = board.value.track?.file
    if (!track) return
    const requested = isTauri() ? await invoke<boolean>('start_in_rhythm') : location.hash === '#rhythm'
    if (
      requested &&
      board.value.track?.file === track &&
      (trackLoading.value || trackLength.value >= 0.03)
    )
      rhythmOpen.value = true
  },
  { once: true },
)
watch(trackLoading, (loading) => {
  if (!loading && trackLength.value < 0.03) rhythmOpen.value = false
})
const audioInput = ref<HTMLInputElement>()
function showMusic(rhythm: boolean) {
  if (galleryOpen.value) toggleGallery()
  if (rhythm) rhythmOpen.value = true
  else revealTrack()
}
function revealTrack() {
  if (!shown.value.includes('track') || !shown.value.includes('lyrics')) {
    if (board.value.track) checkpoint()
    board.value.columns = [...new Set<Column>([...shown.value, 'track', 'lyrics'])]
  }
  nextTick(() => {
    const sheet = document.querySelector('.sheet')
    if (sheet) sheet.scrollLeft = 0
  })
}
async function loadTrack(file?: File) {
  if (!file) return
  try {
    const track = await transport.importTrack(file)
    checkpoint()
    if (!board.value.track) revealTrack()
    board.value.track = track
  } catch (e) {
    $q.notify({ type: 'negative', message: tr('audioFailed') + ' ' + errorText(e) })
  } finally {
    if (audioInput.value) audioInput.value.value = ''
  }
}
function dropTrack(e: DragEvent) {
  if (galleryOpen.value || editor.value || play.value !== undefined || !e.dataTransfer?.files.length)
    return
  const file = Array.from(e.dataTransfer.files).find((f) => audioExtension(f.name))
  if (file) void loadTrack(file)
}
function removeTrack() {
  transport.pause()
  checkpoint()
  delete board.value.track
}
function preview() {
  const continuing =
    board.value.track && transport.time.value > 0 && transport.time.value < timing.value.total
  play.value = continuing ? -1 : 0
}
const currentColumn = ref<Column>()
function identifyColumn(event: Event) {
  const key = (event.target as Element).closest<HTMLElement>('[data-column]')?.dataset.column
  currentColumn.value = columns.find((id) => id === key)
}
const shown = computed<Column[]>({
  get: () => board.value.columns ?? defaults,
  set: (value) => {
    checkpoint()
    board.value.columns = value
  },
})
const active = computed(() => columns.filter((key) => shown.value.includes(key)))
const layout = computed(() =>
  [
    '58px',
    'minmax(320px,2.1fr)',
    ...active.value.map((key) => {
      if (key === 'track') return 'minmax(90px,0.54fr)'
      if (shown.value.includes('track'))
        return key === 'action' ? 'minmax(163px,1.15fr)' : 'minmax(142px,1fr)'
      return key === 'action' ? 'minmax(195px,1.18fr)' : 'minmax(170px,1fr)'
    }),
    '94px',
  ].join(' '),
)
const annotated = ref(true)
const file = ref<HTMLInputElement>(),
  title = ref<HTMLInputElement>()
const drag = ref(-1),
  over = ref(-1)
const shots = [
  'Weit',
  'Totale',
  'Halbtotale',
  'Amerikanisch',
  'Halbnah',
  'Nahaufnahme',
  'Großaufnahme',
  'Detail',
]
function edit<K extends keyof Scene>(s: Scene, key: K, v: Scene[K]) {
  if (s[key] === v) return
  checkpoint(s.id + key)
  s[key] = v
}
function duration(s: Scene, e: Event) {
  const input = e.target as HTMLInputElement
  const n = readSeconds(input.value)
  if (n >= 0.01 && n <= 86400) edit(s, 'duration', n)
  else $q.notify(tr('invalidDuration'))
  input.value = durationText(s.duration)
}
function changeStart(i: number, e: Event) {
  const input = e.target as HTMLInputElement
  const n = readSeconds(input.value)
  const previous = i === 0 ? 0 : timing.value.shots[i - 1].start
  const difference = Math.round((n - previous) * 100) / 100
  if (!Number.isFinite(n) || difference < (i === 0 ? 0 : 0.01) || difference > 86400) {
    $q.notify(i === 0 ? tr('invalidStart') : tr('invalidNext', { time: seconds(previous) }))
  } else if (i > 0) edit(scenes.value[i - 1], 'duration', difference)
  else if (board.value.offset !== n) {
    checkpoint()
    board.value.offset = n
  }
  input.value = seconds(timing.value.shots[i].start)
}
function add(i: number, source?: Scene) {
  checkpoint()
  const s = source ? duplicateScene(source) : empty()
  chosenId.value = s.id
  scenes.value.splice(i, 0, s)
  nextTick(() => {
    const row = document.getElementById('row-' + s.id)
    row?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    row?.querySelector<HTMLTextAreaElement>('.scene-title')?.focus({ preventScroll: true })
  })
}
function toggleGallery() {
  transport.pause()
  galleryOpen.value = !galleryOpen.value
  window.scrollTo(0, 0)
}
function appendConcepts(items: Concept[]) {
  if (!items.length) return
  checkpoint()
  board.value.gallery = [...(board.value.gallery || []), ...items]
}
async function collectScene(s: Scene, i: number) {
  if (importing.value) return
  importing.value = true
  try {
    s = composition.value.frames[i]
    const svg = document.querySelectorAll<SVGSVGElement>('.frame > svg.overlay')[i]
    const art =
      s.crop || s.filter || s.marks.some((m) => m.type === 'pen' || m.layer) || !s.image
        ? await addImage((await renderFrame(s, svg, false)).toDataURL('image/png'))
        : s.image
    appendConcepts([
      { id: crypto.randomUUID(), image: art, title: s.title || tr('scene') + ' ' + number(i) },
    ])
    $q.notify({ message: tr('collected'), timeout: 1500 })
  } catch (e) {
    $q.notify({ message: errorText(e), type: 'negative' })
  } finally {
    importing.value = false
  }
}
async function importConcepts(files: File[]) {
  if (importing.value) return
  importing.value = true
  const items: Concept[] = []
  try {
    for (const file of files) {
      try {
        if (file.size > 20_000_000) throw Error(tr('imageLimit'))
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error(tr('badImage'))
        const url = await dataUrl(file)
        const img = new Image()
        img.src = url
        await img.decode()
        items.push({
          id: crypto.randomUUID(),
          image: await addImage(url),
          title: file.name.replace(/\.[^.]+$/, ''),
        })
      } catch (e) {
        $q.notify({ message: file.name + ' · ' + errorText(e), type: 'negative' })
      }
    }
    appendConcepts(items)
  } finally {
    importing.value = false
  }
}
function renameConcept(item: Concept, title: string) {
  checkpoint('concept-' + item.id)
  item.title = title
}
function removeConcept(item: Concept) {
  checkpoint()
  removeCard(board.value, item)
}
function placeConcept(item: Concept, scene?: Scene) {
  checkpoint()
  const target = scene || empty()
  replaceBackground(target, item.image)
  if (!scene) {
    target.title = item.title
    scenes.value.push(target)
  }
  galleryOpen.value = false
  nextTick(() => document.getElementById('row-' + target.id)?.scrollIntoView({ block: 'center' }))
}
function renameBoard(e: Event) {
  checkpoint('title')
  board.value.title = (e.target as HTMLInputElement).value
}
function beginDrag(i: number, id: string, e: DragEvent) {
  drag.value = i
  e.dataTransfer?.setData('text/plain', id)
}
function move(i: number, to: number) {
  drag.value = over.value = -1
  if (i < 0 || i === to || to < 0 || to >= scenes.value.length) return
  checkpoint()
  scenes.value.splice(to, 0, scenes.value.splice(i, 1)[0])
  if (ribbonVisible.value) chosenId.value = scenes.value[to].id
}
function confirm(title: string, message: string, label: string, action: () => void) {
  $q.dialog({
    title,
    message,
    cancel: { label: tr('cancel'), flat: true, noCaps: true },
    ok: { label, noCaps: true, unelevated: true },
  }).onOk(action)
}
function remove(s: Scene) {
  const uses = scenes.value.filter((row) => row.marks.some((m) => m.layer?.source === s.id))
  confirm(
    tr('confirmDelete'),
    (s.title || tr('untitled')) +
      (uses.length ? ' · ' + tr('referencedLayer', { count: String(uses.length) }) : ''),
    tr('delete'),
    () => {
      const i = scenes.value.findIndex((t) => t.id === s.id)
      if (i >= 0) {
        checkpoint()
        removeScene(scenes.value, s.id)
      }
    },
  )
}
function updateScene(s: Scene, linked: Scene[] = []) {
  const reveal = !stripsEnabled.value && !composition.value.spanning
  checkpoint()
  for (const row of [s, ...linked]) {
    const index = scenes.value.findIndex((t) => t.id === row.id)
    if (index >= 0) scenes.value[index] = row
  }
  if (reveal && composition.value.spanning) toggleStrips()
  editor.value = undefined
}
function newBoard() {
  confirm(tr('confirmNew'), tr('replaceBoard'), tr('create'), () => {
    checkpoint()
    galleryOpen.value = false
    board.value = { title: '', offset: 0, columns: [...defaults], scenes: [empty()] }
    nextTick(() => title.value?.focus())
  })
}
async function exportClips() {
  transport.pause()
  const shots = cutPlan(board.value)
  if (!shots.some((s) => s.clips.length)) {
    $q.notify({ message: tr('noVideoSources') })
    return
  }
  const progress = new Channel<[number, number]>()
  const notice = $q.notify({
    group: false,
    timeout: 0,
    spinner: true,
    message: tr('clipExport'),
    actions: [
      {
        label: tr('cancel'),
        color: 'white',
        handler: () => {
          void invoke('cancel_clips')
        },
      },
    ],
  })
  progress.onmessage = ([index, total]) =>
    notice({ message: tr('clipExport') + ' · ' + index + ' / ' + total })
  try {
    const result = await invoke<{
      folder: string
      written: number
      missing: number
      failed: number
      short: number
      cancelled: boolean
    } | null>('export_clips', {
      shots,
      title: board.value.title,
      destination: tr('clipDestination'),
      locate: tr('clipLocate'),
      progress,
    })
    if (!result) return
    $q.dialog({
      title: result.cancelled ? tr('clipCancelled') : tr('clipExport'),
      message:
        tr('clipSummary', {
          written: String(result.written),
          missing: String(result.missing),
          failed: String(result.failed),
          short: String(result.short),
        }) +
        ' ' +
        result.folder,
      ok: { label: tr('close'), noCaps: true },
    })
  } finally {
    notice()
  }
}
async function exportBoard(format: string) {
  if (exporting.value) return
  exporting.value = true
  try {
    if (format === 'clips') return await exportClips()
    if (format === 'pdf') {
      await (
        await import('./pdf')
      ).exportPdf({ ...board.value, scenes: composition.value.frames }, annotated.value)
      return
    }
    await download(
      await projectBlob(board.value),
      (board.value.title || tr('board')) + '.frameboard.json',
    )
  } catch (e) {
    $q.notify({ type: 'negative', message: errorText(e) })
  } finally {
    exporting.value = false
  }
}
async function openFile() {
  const f = file.value?.files?.[0]
  if (!f) return
  file.value!.value = ''
  importing.value = true
  try {
    const pack = JSON.parse(await f.text())
    const b: Board = parse(JSON.stringify(pack.board))
    if (b.track)
      b.track = {
        ...b.track,
        ...(await storeAudio(b.track.label, pack.assets[b.track.file], b.track.file)),
      }
    const names = new Map<string, string>()
    for (const name of sceneImages(b)) names.set(name, await addImage(pack.assets[name]))
    for (const c of b.gallery || []) c.image = names.get(c.image)!
    for (const s of b.scenes) {
      if (s.image) s.image = names.get(s.image)!
      for (const m of s.marks) if (m.layer?.image) m.layer.image = names.get(m.layer.image)!
    }
    if (b.videoSources)
      b.videoSources = Object.fromEntries(
        Object.entries(b.videoSources)
          .filter(([image]) => names.has(image))
          .map(([image, video]) => [names.get(image)!, video]),
      )
    await loadImages(b)
    confirm(
      tr('confirmOpen'),
      tr('openMessage', { name: b.title || tr('untitled') }),
      tr('open'),
      () => {
        checkpoint()
        galleryOpen.value = false
        board.value = b
      },
    )
  } catch (e) {
    $q.notify({ message: tr('openFailed') + ' ' + errorText(e), type: 'negative' })
  } finally {
    importing.value = false
  }
}
function option(command: string) {
  switch (command) {
    case 'settings':
      share.value?.settings()
      break
    case 'handbook':
      helpTopic.value = 'contents'
      break
    case 'audio':
      audioInput.value?.click()
      break
    case 'add':
      galleryOpen.value = false
      add(scenes.value.length)
      break
    case 'undo':
      undo()
      break
    case 'redo':
      undo(true)
      break
    case 'open':
      file.value?.click()
      break
    case 'new':
      newBoard()
      break
    default:
      void exportBoard(command)
  }
}
function key(e: KeyboardEvent) {
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key === 'F1' &&
    play.value === undefined &&
    !videoOpen.value &&
    !document.querySelector('.q-dialog')
  ) {
    e.preventDefault()
    if (!e.repeat) toggleRibbon()
    return
  }
  if (adjusting.value !== undefined || asset.value || rhythmOpen.value || e.isComposing) return
  if (
    !galleryOpen.value &&
    e.code === 'Space' &&
    board.value.track &&
    !editor.value &&
    play.value === undefined &&
    !focused.value &&
    !(e.target as HTMLElement)?.closest('.q-menu,.q-dialog')
  ) {
    e.preventDefault()
    if (!e.repeat) transport.toggle()
    return
  }
  if (busy.value || !(e.ctrlKey || e.metaKey)) return
  if (e.key.toLowerCase() === 'z' || e.key === 'y') {
    e.preventDefault()
    undo(e.shiftKey || e.key === 'y')
  }
}
function focus(e: FocusEvent) {
  focused.value = e.type === 'focusin' && (e.target as HTMLElement).matches('input,textarea,select')
  if (!focused.value) historyEnd()
}
const apiPlayer = ref<InstanceType<typeof Player>>()
const requested = shallowRef<{ name: string; valid: () => boolean }>()
const jobLabels = {
  new: 'newBoard',
  open: 'openProject',
  audio: 'loadTrack',
  clips: 'clipExport',
  originals: 'originalVideos',
  settings: 'settings',
  help: 'handbook',
  rhythm: 'rhythm',
  gallery: 'gallery',
} as const
function approveRequest() {
  const job = requested.value
  requested.value = undefined
  if (!job || !job.valid()) return
  // These actions are dispatched only by the user's own button press.
  switch (job.name) {
    case 'rhythm':
      showMusic(true)
      break
    case 'gallery':
      toggleGallery()
      break
    case 'originals':
      apiPlayer.value?.originals()
      break
    case 'help':
      option('handbook')
      break
    default:
      option(job.name)
  }
}
const {
  mode: apiMode,
  stop: stopApi,
  switching: apiSwitching,
  invalidate: apiChanged,
} = useLocalApi({
  board,
  tools: {
    transport,
    display: { annotated, ribbon: ribbonVisible, strips: stripsEnabled },
    player: (action: Args) => apiPlayer.value?.controlPlayback(action),
    offer: (name, valid) => {
      const job = { name, valid }
      requested.value = job
      setTimeout(() => {
        if (requested.value === job) requested.value = undefined
      }, 60000)
    },
  },
  diskCurrent,
  saved,
  checkpoint,
  undo: (redo) => undo(redo, true),
  selected: () => chosen.value?.id,
  editor: () => liveEditor.value,
  choose: chooseRow,
  open: openEditor,
  previewing: () => play.value !== undefined,
  preview: (i) => {
    play.value = i
  },
  close: closePreview,
  discard: () => {
    editor.value = undefined
  },
  publish: () => share.value?.changed(),
  blocked: (playback = false) =>
    !ready.value ||
    !!selection.value ||
    !!helpTopic.value ||
    adjusting.value !== undefined ||
    !!asset.value ||
    rhythmOpen.value ||
    videoOpen.value ||
    galleryOpen.value ||
    drag.value >= 0 ||
    (musicBusy.value && play.value === undefined && !(playback && playing.value)) ||
    focused.value ||
    importing.value ||
    exporting.value ||
    !!document.querySelector('.q-dialog, .q-menu, input:focus, textarea:focus, select:focus'),
})
watch([apiMode, board, play, editor, chosenId], () => {
  requested.value = undefined
})
function drawingChanged() {
  apiChanged()
  share.value?.changed()
}
onMounted(() => window.addEventListener('keydown', key))
onUnmounted(() => window.removeEventListener('keydown', key))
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
    <header :inert="!!editor || rhythmOpen">
      <input
        type="file"
        ref="audioInput"
        hidden
        :accept="audioAccept"
        @change="loadTrack(($event.target as HTMLInputElement).files?.[0])"
      />
      <input ref="file" type="file" accept=".json" hidden @change="openFile" />

      <Ribbon
        v-if="ready && ribbonVisible && !editor && !rhythmOpen"
        :tabs="
          galleryOpen
            ? ['gallery', 'picture', 'track', 'project']
            : ['board', 'scene', 'picture', 'track', 'project']
        "
        :context="
          galleryOpen
            ? concept?.title
            : chosen
              ? number(chosenIndex) + ' · ' + chosen.title
              : board.title
        "
        :can-undo="!!past.length"
        :can-redo="!!future.length"
        :status="saveState"
        :switch-to="galleryOpen ? 'board' : 'gallery'"
        :switch-disabled="importing || gallery?.picking"
        preview-label="preview"
        :preview-disabled="!scenes.length || trackLoading"
        @step="undo"
        @switch="toggleGallery"
        @preview="preview"
        v-slot="{ tab }"
      >
        <template v-if="tab === 'board'">
          <Cmd icon="add" :label="tr('newScene')" @click="option('add')" />
          <Cmd icon="o_edit" :label="tr('editSketch')" :disabled="!chosen" @click="openEditor(chosen)" />
          <hr />
          <Cmd icon="view_column" :label="tr('columns')"><ColumnMenu v-model="shown" /></Cmd>
          <Cmd
            icon="visibility"
            :label="tr(annotated ? 'hideMarks' : 'showMarks')"
            @click="annotated = !annotated"
          />
          <Cmd
            v-if="composition.spanning"
            icon="view_week"
            :label="tr('imageTracks')"
            :active="showStrips"
            @click="toggleStrips"
          />
        </template>
        <template v-else-if="tab === 'project'">
          <Cmd icon="note_add" data-help="save" :label="tr('newBoard')" @click="option('new')" />
          <Cmd icon="folder_open" data-help="save" :label="tr('openProject')" @click="option('open')" />
          <Cmd
            icon="file_download"
            data-help="save"
            :label="tr('exportProject')"
            @click="option('json')"
          />
          <hr />
          <Cmd icon="picture_as_pdf" data-help="share" :label="tr('pdf')" @click="option('pdf')" />
          <Cmd
            v-if="isTauri()"
            icon="content_cut"
            data-help="clips"
            :label="tr('clipExport')"
            @click="option('clips')"
          />
          <hr />
          <Cmd
            v-if="isTauri()"
            class="open-settings"
            icon="settings"
            data-help="lanPort"
            :label="tr('settings')"
            @click="option('settings')"
          />
          <Cmd icon="translate" data-help="interface" :label="tr('language')"
            ><q-list
              ><q-item
                v-for="(label, code) in languages"
                :key="code"
                clickable
                v-close-popup
                @click="selectLanguage(code)"
                >{{ label }} <q-icon v-if="language === code" name="done" /></q-item></q-list
          ></Cmd>
          <Cmd
            icon="o_menu_book"
            data-help="interface"
            :label="tr('handbook')"
            @click="option('handbook')"
          />
        </template>
        <template v-else-if="tab === 'track'">
          <Cmd
            icon="library_music"
            data-help="music"
            :label="tr(board.track ? 'replaceTrack' : 'loadTrack')"
            @click="option('audio')"
          />
          <template v-if="board.track">
            <Cmd icon="visibility" :label="tr('showTrack')" @click="showMusic(false)" />
            <hr />
            <Cmd
              :icon="playing ? 'pause' : 'play_arrow'"
              :label="tr(playing ? 'pauseMusic' : 'playMusic')"
              :disabled="trackLoading"
              @click="transport.toggle()"
            />
            <Cmd icon="skip_previous" :label="tr('rewind')" @click="transport.seek(0)" />
            <Cmd
              icon="graphic_eq"
              data-help="rhythm"
              :label="tr('rhythm')"
              :disabled="trackLoading || trackLength < 0.03"
              @click="showMusic(true)"
            />
            <hr />
            <Cmd icon="delete_outline" :label="tr('removeTrack')" @click="removeTrack" />
          </template>
        </template>
        <template v-else-if="galleryOpen">
          <template v-if="tab === 'gallery' || !concept">
            <Cmd
              icon="add_photo_alternate"
              :label="tr('addConcept')"
              :disabled="importing"
              @click="gallery?.addImages()"
            />
            <Cmd
              icon="movie"
              data-help="import"
              :label="tr('importVideo')"
              :disabled="importing || gallery?.picking"
              @click="gallery?.pick()"
            />
            <Cmd
              icon="folder_open"
              data-help="import"
              :label="tr('folder')"
              :disabled="importing || gallery?.picking"
              @click="gallery?.pickFolder()"
            />
          </template>
          <template v-if="concept">
            <hr v-if="tab === 'gallery'" />
            <select
              :value="concept.id"
              :aria-label="tr('picture')"
              @change="gallery?.select(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="(c, i) in board.gallery" :value="c.id" :key="c.id">
                {{ number(i) }} · {{ c.title }}
              </option>
            </select>
            <Cmd icon="zoom_in" :label="tr('enlargeImage')" @click="gallery?.enlarge(concept.id)" />
            <Cmd icon="add" :label="tr('placeConcept')" @click="placeConcept(concept)" />
            <Cmd icon="o_movie" :label="tr('replaceConcept')" :disabled="!scenes.length">
              <q-list
                ><q-item
                  v-for="(s, n) in scenes"
                  :key="s.id"
                  clickable
                  v-close-popup
                  @click="placeConcept(concept, s)"
                >
                  {{ number(n) }} · {{ s.title || tr('untitled') }}
                </q-item></q-list
              >
            </Cmd>
            <Cmd
              v-if="concept.video"
              icon="movie"
              :label="tr('findVideoFrame')"
              @click="gallery?.pick(concept)"
            />
            <Cmd icon="delete_outline" :label="tr('removeConcept')" @click="removeConcept(concept)" />
          </template>
        </template>
        <template v-else-if="chosen">
          <select
            :value="chosen.id"
            :aria-label="tr('scene')"
            @change="chooseRow(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="(s, i) in scenes" :key="s.id" :value="s.id">
              {{ number(i) }} · {{ s.title || tr('untitled') }}
            </option>
          </select>
          <Cmd icon="o_edit" :label="tr('editSketch')" @click="openEditor(chosen)" />
          <template v-if="tab === 'scene'">
            <Cmd icon="play_arrow" :label="tr('playFrom')" @click="play = chosenIndex" />
            <Cmd icon="o_gradient" :label="tr('transition')"
              ><q-list
                ><q-item
                  v-for="t in transitions"
                  :key="t"
                  clickable
                  v-close-popup
                  @click="edit(chosen, 'transition', t)"
                  >{{ term(t) }}<q-icon v-if="chosen.transition === t" name="done" /></q-item></q-list
            ></Cmd>
            <hr />
            <Cmd icon="vertical_align_top" :label="tr('insertBefore')" @click="add(chosenIndex)" />
            <Cmd icon="vertical_align_bottom" :label="tr('insertAfter')" @click="add(chosenIndex + 1)" />
            <Cmd icon="content_copy" :label="tr('duplicate')" @click="add(chosenIndex + 1, chosen)" />
            <Cmd
              icon="arrow_upward"
              :label="tr('up')"
              :disabled="chosenIndex === 0"
              @click="move(chosenIndex, chosenIndex - 1)"
            />
            <Cmd
              icon="arrow_downward"
              :label="tr('down')"
              :disabled="chosenIndex === scenes.length - 1"
              @click="move(chosenIndex, chosenIndex + 1)"
            />
            <Cmd icon="delete_outline" :label="tr('deleteScene')" @click="remove(chosen)" />
          </template>
          <template v-else>
            <Cmd
              icon="tune"
              :label="tr('adjustImage')"
              :disabled="!chosen.image"
              @click="adjustImage(chosenIndex)"
            />
            <Cmd
              icon="view_week"
              :label="tr('imageTracks')"
              :disabled="!composition.strips[chosenIndex].length"
            >
              <q-list
                ><StripMenu
                  :bars="composition.strips[chosenIndex]"
                  :count="scenes.length"
                  :scene-id="chosen.id"
                  @resize="resizeBar"
                  @edit="selectStrip($event, chosenIndex)"
              /></q-list>
            </Cmd>
            <Cmd
              icon="o_collections"
              :label="tr('collect')"
              @click="collectScene(chosen, chosenIndex)"
            />
            <Cmd icon="o_photo_library" :label="tr('useConcept')" :disabled="!board.gallery?.length">
              <q-list
                ><q-item
                  v-for="c in board.gallery"
                  :key="c.id"
                  clickable
                  v-close-popup
                  @click="placeConcept(c, chosen)"
                  ><img :src="images[c.image]" width="64" height="40" style="object-fit: contain" />{{
                    c.title || tr('untitled')
                  }}</q-item
                ></q-list
              >
            </Cmd>
          </template>
        </template>
        <Cmd v-else icon="add" :label="tr('newScene')" @click="option('add')" />
      </Ribbon>
      <div v-if="!ribbonVisible" class="topbar">
        <q-menu context-menu touch-position v-if="ready"><ColumnMenu v-model="shown" /></q-menu>
        <q-btn
          flat
          no-caps
          class="brand"
          icon="o_movie"
          label="Frameboard"
          icon-right="expand_more"
          :disable="!ready"
          :aria-label="tr('projectMenu')"
        >
          <q-menu
            ><Options
              v-model:shown="shown"
              v-model:annotated="annotated"
              :undo="!!past.length"
              :redo="!!future.length"
              @action="option"
          /></q-menu>
        </q-btn>
        <q-btn
          flat
          no-caps
          data-help="gallery"
          class="switch-view"
          :icon="galleryOpen ? 'o_view_agenda' : 'o_collections'"
          :label="tr(galleryOpen ? 'board' : 'gallery')"
          :disable="!ready || importing"
          @click="toggleGallery"
        />
        <q-space />
        <span class="status"><q-icon size="16px" :name="saveState.icon" />{{ saveState.label }}</span>
        <q-btn
          flat
          no-caps
          v-if="!galleryOpen"
          data-help="preview"
          class="preview"
          icon="play_arrow"
          :label="tr('preview')"
          :disable="!scenes.length || trackLoading"
          @click="preview"
        />
        <RibbonToggle />
        <q-btn round flat icon="more_horiz" :aria-label="tr('more')" :disable="!ready">
          <q-menu
            ><Options
              v-model:shown="shown"
              v-model:annotated="annotated"
              :undo="!!past.length"
              :redo="!!future.length"
              @action="option"
          /></q-menu>
        </q-btn>
      </div>
    </header>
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
        <section class="summary" :inert="!!editor">
          <div class="intro">
            <h1>
              <span class="title-sizer" :data-title="board.title || tr('untitled')">
                <input
                  ref="title"
                  size="1"
                  :placeholder="tr('untitled')"
                  :value="board.title"
                  :aria-label="tr('boardTitle')"
                  @input="renameBoard"
                  @keydown.enter="!$event.isComposing && title?.blur()"
                />
              </span>
            </h1>
          </div>
          <div v-if="galleryOpen" class="meta">
            <span
              >{{ tr('conceptCount') }} <b>{{ board.gallery?.length || 0 }}</b></span
            >
          </div>
          <div v-else class="meta">
            <span
              >{{ tr('scenes') }} <b>{{ String(scenes.length).padStart(2, '0') }}</b></span
            >
            <span
              >{{ tr('length') }} <b>{{ stamp(timing.total) }}</b></span
            >
            <span>{{ tr('format') }} <b>16:9</b></span>
          </div>
          <div class="stamp">{{ tr(galleryOpen ? 'gallery' : 'board') }}</div>
          <q-menu context-menu touch-position self="center start"
            ><Options
              v-model:shown="shown"
              v-model:annotated="annotated"
              :undo="!!past.length"
              :redo="!!future.length"
              @action="option"
          /></q-menu>
        </section>
        <Gallery
          ref="gallery"
          v-if="galleryOpen"
          :items="board.gallery || []"
          :scenes="scenes"
          :busy="importing"
          @import="importConcepts"
          @video="videoOpen = $event"
          @grab="appendConcepts"
          @remove="removeConcept"
          @place="placeConcept"
          @rename="renameConcept"
        />
        <TrackBar
          v-if="board.track && !editor && !galleryOpen"
          :label="board.track.label"
          :visible="shown.includes('track') && shown.includes('lyrics')"
          @rhythm="rhythmOpen = true"
          @remove="removeTrack"
          @replace="audioInput?.click()"
          @reveal="revealTrack"
        />
        <div v-if="!board.track && trackLoading" class="track-loading">{{ tr('readingTrack') }}</div>
        <section
          v-show="!galleryOpen"
          class="sheet"
          :class="{ musical: shown.includes('track'), 'no-notes': !active.length }"
          :style="{ '--grid': layout, '--count': active.length }"
        >
          <div class="sheet-inner">
            <div
              class="grid headings"
              :inert="!!editor"
              :title="tr('columnHint')"
              @contextmenu.capture="identifyColumn"
              @touchstart.passive="identifyColumn"
            >
              <div class="counter">{{ tr('num') }}</div>
              <div class="art-head">
                <button
                  v-if="composition.spanning"
                  class="toggle-strips"
                  :aria-pressed="showStrips"
                  :title="tr('imageTracks')"
                  @click="toggleStrips"
                >
                  <q-icon name="view_week" />{{ tr('imageTracks') }}</button
                >{{ tr('picture') }}
              </div>
              <div v-for="key in active" :key="key" :data-column="key">
                <button
                  v-if="key === 'track'"
                  class="track-title"
                  :title="tr('loadOrReplace')"
                  @click="audioInput?.click()"
                >
                  {{ tr('track') }}
                </button>
                <template v-else>{{ tr(key) }}</template>
              </div>
              <div class="time-head">{{ tr('duration') }}</div>
              <q-menu context-menu touch-position self="center start">
                <ColumnMenu v-model="shown" :current="currentColumn" />
              </q-menu>
            </div>
            <div
              v-if="board.track && shown.includes('track') && board.offset > 0"
              class="grid remainder"
            >
              <div class="extra-notice">{{ tr('leadIn') }}</div>
              <div class="track">
                <TrackCell
                  :start="0"
                  :end="board.offset"
                  :row="-1"
                  :markers="board.track?.markers"
                  :follow="play === undefined && !focused && !rhythmOpen"
                />
              </div>
            </div>
            <template v-for="(s, i) in scenes" :key="s.id">
              <article
                :inert="!!editor"
                class="grid scene"
                @pointerdown.capture="chosenId = s.id"
                @focusin="chosenId = s.id"
                :data-index="i"
                @contextmenu.capture="stripContext"
                @touchstart.passive="stripContext"
                :id="'row-' + s.id"
                :class="{
                  'ribbon-chosen': ribbonVisible && !editor && chosen === s,
                  'strip-target': selection && i >= selection.start && i <= selection.end,
                  editing: editor?.id === s.id,
                  over: over === i && drag !== i,
                  sounding: !!board.track && activeShot === i,
                }"
                @dragover.prevent="over = drag >= 0 ? i : -1"
                @drop.prevent="move(drag, i)"
              >
                <div
                  class="counter"
                  draggable="true"
                  @dragstart="beginDrag(i, s.id, $event)"
                  @dragend="drag = over = -1"
                >
                  <button
                    data-help="sceneMenu"
                    class="num"
                    :title="tr('sceneMenu')"
                    :aria-label="tr('sceneMenu') + ' ' + number(i)"
                    @click="sceneMenu(s.id, $event)"
                  >
                    {{ number(i) }}
                  </button>
                </div>
                <div class="art" :class="{ 'has-strips': showStrips }">
                  <div
                    v-if="showStrips"
                    data-help="spans"
                    class="asset-strips"
                    :style="{ width: composition.slots * 13 + 9 + 'px' }"
                  >
                    <button
                      v-for="bar in composition.strips[i]"
                      :key="bar.slot"
                      class="asset-bar"
                      :class="{ first: bar.first, final: bar.final, muted: bar.mark?.layer.hidden }"
                      :data-slot="bar.slot"
                      :aria-label="stripLabel(bar)"
                      :title="stripLabel(bar) + (bar.mark?.layer.locked ? '' : ' · ' + tr('dragSpan'))"
                      @pointerdown="stripDrag.begin(bar, i, $event)"
                      @pointermove="stripDrag.move"
                      @pointerup="stripDrag.finish"
                      @lostpointercapture="stripDrag.cancel"
                      @pointercancel="stripDrag.cancel"
                      @click.capture="stripDrag.suppressClick"
                      :style="{
                        left: (100 * (bar.slot + 0.5)) / composition.slots + '%',
                        width: 'min(13px,' + 100 / composition.slots + '%)',
                        top: 'calc(' + bar.from * 100 + '% + ' + (bar.first ? 2 : -1) + 'px)',
                        bottom: 'calc(' + (1 - bar.to) * 100 + '% + ' + (bar.final ? 2 : -1) + 'px)',
                        '--bar': stripColor(bar.image),
                      }"
                      @click="selectStrip(bar, i)"
                    />
                  </div>
                  <div class="frame-wrap">
                    <label
                      data-help="times"
                      class="timestamp"
                      :title="i === 0 ? tr('firstStart') : tr('otherStart')"
                    >
                      <input
                        inputmode="decimal"
                        :aria-label="tr('sceneStart') + ' ' + number(i)"
                        :style="{ width: seconds(timing.shots[i].start).length + 0.3 + 'ch' }"
                        :value="seconds(timing.shots[i].start)"
                        @focus="($event.target as HTMLInputElement).select()"
                        @change="changeStart(i, $event)"
                        @keydown.enter="($event.target as HTMLInputElement).blur()"
                      /><span>s</span>
                    </label>
                    <button
                      class="frame"
                      :aria-label="tr('editSketch') + ' ' + number(i)"
                      @click="openEditor(s)"
                    >
                      <img
                        v-if="s.image"
                        :src="sceneImage(s)"
                        :style="imageStyle(s)"
                        :alt="s.title"
                        draggable="false"
                      />
                      <span
                        v-else-if="!composition.frames[i].marks.length && editor?.id !== s.id"
                        class="empty"
                        ><q-icon name="o_add_photo_alternate" />{{ tr('draw') }}</span
                      >
                      <Overlay :marks="annotated ? s.marks : s.marks.filter((m) => m.type === 'pen')">
                        <LayerStack :scene="composition.frames[i]" :scenes="scenes" />
                      </Overlay>
                      <span v-if="editor?.id === s.id" class="editing-stamp">
                        <q-icon name="o_draw" />{{ tr('inProgress') }}
                      </span>
                      <span v-else class="hover-edit"><q-icon name="o_draw" /> {{ tr('edit') }}</span>
                    </button>
                  </div>
                </div>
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
                          ><q-item
                            v-for="shot in shots"
                            clickable
                            v-close-popup
                            @click="edit(s, 'shot', shot)"
                            >{{ term(shot) }}</q-item
                          ></q-list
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
                        ><q-item
                          v-for="t in transitions"
                          clickable
                          v-close-popup
                          @click="edit(s, 'transition', t)"
                          >{{ term(t) }}</q-item
                        ></q-list
                      ></q-menu
                    >
                  </button>
                </div>
                <q-menu
                  context-menu
                  touch-position
                  self="center start"
                  :ref="
                    (el) => {
                      if (el) menus.set(s.id, el as QMenu)
                      else menus.delete(s.id)
                    }
                  "
                >
                  <q-list class="scene-commands">
                    <q-item clickable v-close-popup @click="openEditor(s)"
                      ><q-icon name="o_edit" />{{ tr('editSketch') }}</q-item
                    >
                    <q-item
                      v-if="s.image"
                      data-help="look"
                      class="adjust-image"
                      clickable
                      v-close-popup
                      @click="adjustImage(i)"
                      ><q-icon name="tune" />{{ tr('adjustImage') }}</q-item
                    >
                    <StripMenu
                      :bars="composition.strips[i]"
                      :count="scenes.length"
                      :slot="contextSlot"
                      :scene-id="s.id"
                      @resize="resizeBar"
                      @edit="selectStrip($event, i)"
                    />
                    <q-item clickable v-close-popup @click="collectScene(s, i)"
                      ><q-icon name="o_collections" />{{ tr('collect') }}</q-item
                    >
                    <q-item v-if="board.gallery?.length" clickable
                      ><q-icon name="o_photo_library" />{{ tr('useConcept') }}<q-space /><q-icon
                        name="chevron_right"
                      />
                      <q-menu anchor="top end" self="top start"
                        ><q-list>
                          <q-item
                            v-for="c in board.gallery"
                            :key="c.id"
                            clickable
                            v-close-popup="2"
                            @click="placeConcept(c, s)"
                          >
                            <img
                              :src="images[c.image]"
                              width="64"
                              height="40"
                              style="object-fit: contain"
                            />{{ c.title || tr('untitled') }}
                          </q-item>
                        </q-list></q-menu
                      >
                    </q-item>
                    <q-item clickable v-close-popup @click="play = i"
                      ><q-icon name="play_arrow" />{{ tr('playFrom') }}</q-item
                    >
                    <q-item clickable
                      ><q-icon name="o_gradient" />{{ tr('transition') }}<q-space /><q-icon
                        name="chevron_right"
                      />
                      <q-menu anchor="top end" self="top start"
                        ><q-list>
                          <q-item
                            v-for="t in transitions"
                            clickable
                            v-close-popup="2"
                            @click="edit(s, 'transition', t)"
                            >{{ term(t) }}<q-icon v-if="s.transition === t" name="done"
                          /></q-item> </q-list
                      ></q-menu>
                    </q-item>
                    <q-item clickable v-close-popup @click="add(i)"
                      ><q-icon name="vertical_align_top" />{{ tr('insertBefore') }}</q-item
                    >
                    <q-item clickable v-close-popup @click="add(i + 1)"
                      ><q-icon name="add" />{{ tr('insertAfter') }}</q-item
                    >
                    <q-item clickable v-close-popup @click="add(i + 1, s)"
                      ><q-icon name="content_copy" />{{ tr('duplicate') }}</q-item
                    >
                    <q-item clickable v-close-popup :disable="i === 0" @click="move(i, i - 1)"
                      ><q-icon name="arrow_upward" />{{ tr('up') }}</q-item
                    >
                    <q-item
                      clickable
                      v-close-popup
                      :disable="i === scenes.length - 1"
                      @click="move(i, i + 1)"
                      ><q-icon name="arrow_downward" />{{ tr('down') }}</q-item
                    >
                    <q-item clickable v-close-popup class="text-primary" @click="remove(s)"
                      ><q-icon name="o_delete" />{{ tr('deleteScene') }}</q-item
                    >
                  </q-list>
                </q-menu>
              </article>
              <Editor
                v-if="editor && editor.id === s.id"
                :ref="(el) => (liveEditor = el as InstanceType<typeof Editor>)"
                @changed="drawingChanged"
                :scene="scenes[i]"
                :scenes="scenes"
                :gallery="board.gallery || []"
                :previewing="play !== undefined"
                :strips="composition.strips[i]"
                @preview="previewDraft(i, $event)"
                :draft="editor"
                @update:draft="editor = $event"
                @close="editor = undefined"
                @save="updateScene"
              />
            </template>
            <div
              v-if="board.track && shown.includes('track') && trackLength > timing.total"
              class="grid remainder"
            >
              <div class="extra-notice">
                {{ tr('noScene') }} · {{ stamp(trackLength - timing.total) }}
              </div>
              <div class="track">
                <TrackCell
                  :start="timing.total"
                  :end="trackLength"
                  :row="scenes.length"
                  :markers="board.track?.markers"
                  :follow="play === undefined && !focused && !rhythmOpen"
                />
              </div>
            </div>
          </div>
        </section>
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
