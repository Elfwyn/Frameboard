<script setup lang="ts">
import { uuid } from './identity'
import type { Draft, History, Action } from './sharedDraft'
import { thumbnailUrl } from './model'
import Ribbon from './Ribbon.vue'
import Cmd from './RibbonButton.vue'
import { ribbonVisible } from './ribbon'
import RibbonToggle from './RibbonToggle.vue'
import { tr, term, errorText } from './i18n'
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useQuasar, type QMenu } from 'quasar'
import { type Mark, type Point, type Scene, clone, dataUrl, images, addImage } from './model'
import { clamp, motion, transitions } from './motion'
import { useViewport } from './viewport'
import { helpTopic } from './help'
import Wand from './Wand.vue'
import HistoryButtons from './HistoryButtons.vue'
import { editHistory, historyKey } from './editHistory'
import ImageControls from './ImageControls.vue'
import LayerPanel from './LayerPanel.vue'
import { panelRows, saveOrder, type Level } from './layerOrder'
import { compose, type Strip } from './spans'
import LayerStack from './LayerStack.vue'
import LayerFields from './LayerFields.vue'
import CueFields from './CueFields.vue'
import {
  shapeBox,
  maxMotifScale,
  setMotifScale,
  sizeMotif,
  maskPoints,
  isLayer,
  layerTypes,
  transitionTime,
  type Cue,
  type Layer,
  type LayerMark,
} from './effects'
import { number, type Concept } from './model'
import Overlay from './Overlay.vue'
import { sceneImage, prepareFilter, replaceBackground } from './model'
import { filters, type ImageFilter } from './filters'
import { imageStyle, svgLook, type ImageLook } from './imageLook'
import { cropStyle, fillFrame, zoomCrop, shiftCrop, type Crop } from './crop'
import { credit } from './video'

const props = defineProps<{
  scene: Scene
  scenes: Scene[]
  gallery: Concept[]
  previewing: boolean
  strips: Strip[]
  remote?: History
  uploadImage?: (url: string, title: string) => Promise<string>
  initialLinked?: Record<number, Scene>
}>()
const emit = defineEmits<{
  changed: []
  action: [action: Action]
  preview: [rows: Scene[]]
  save: [s: Scene, linked: Scene[]]
  close: []
}>()
const $q = useQuasar()
const draft = defineModel<Scene>('draft', { required: true })
const index = props.scenes.findIndex((s) => s.id === props.scene.id)
// Edit shared layers on private copies of their original rows. The projected
// marks in frames have scene-relative timing and must never be written back.
const owners = [...new Set(props.strips.filter((bar) => bar.owner < index).map((bar) => bar.owner))]
const linked = ref<Record<number, Scene>>(
  props.initialLinked ?? Object.fromEntries(owners.map((i) => [i, clone(props.scenes[i])])),
)
const editScenes = computed(() =>
  props.scenes.map((s, i) => (i === index ? draft.value : (linked.value[i] ?? s))),
)
const composition = computed(() => compose(editScenes.value))
// Appending the inherited cutouts leaves local mark indices unchanged.
// Only the owner's draft receives geometry edits, never a projected copy.
const canvasMarks = computed(() => [
  ...draft.value.marks,
  ...composition.value.strips[index].flatMap(({ owner, mark }) =>
    owner !== index && mark?.type === 'mask' && mark.layer.flip ? [mark] : [],
  ),
])
const sharedSelection = ref<LayerMark>()
const pick = computed(() => {
  const indices = new Map(canvasMarks.value.map((m, i) => [m, i]))
  const picks = new Map<LayerMark, number>()
  for (const { mark, projected } of composition.value.strips[index]) {
    if (!mark || !projected) continue
    const id = indices.get(mark)
    if (id !== undefined) picks.set(projected, id)
  }
  return picks
})
// A deliberate selection in the list can still reach a completely covered figure.
const pinned = ref<LayerMark>()
const panel = ref<HTMLElement>()
let dimensions: ResizeObserver
onMounted(() => {
  const root = panel.value!
  const row = root.previousElementSibling!
  const sheet = root.closest('.sheet')!
  function fit() {
    root.style.setProperty('--row-height', row.getBoundingClientRect().height + 'px')
    root.style.setProperty('--sheet-width', sheet.clientWidth - 4 + 'px')
  }
  dimensions = new ResizeObserver(fit)
  dimensions.observe(row)
  dimensions.observe(sheet)
  fit()
})
onUnmounted(() => dimensions.disconnect())
const { viewport, point, project, scale, transform, zoom, reset, beginPan, pan } = useViewport()
const selected = ref(-1)
const mark = computed(() => draft.value.marks[selected.value])
const upload = ref<HTMLInputElement>()
const menuOpen = ref(false)
const menu = ref<QMenu>()
const red = '#e53e36',
  green = '#168463',
  blue = '#215cc5'
const palette = [red, green, blue, '#244987', '#141b2a', '#ffffff']
const penColor = ref('#244987')
const stroke = ref(6)
const montageTools = layerTypes.map((type) => ({ type, name: tr(type), shortcut: '', color: '#974887' }))
const tools = [
  { type: 'arrow', name: tr('pan'), shortcut: tr('shift'), color: red },
  { type: 'zoom', name: tr('targetFrame'), shortcut: tr('ctrl'), color: green },
  { type: 'start', name: tr('startFrame'), shortcut: tr('ctrlShift'), color: green },
  { type: 'note', name: tr('noteArrow'), shortcut: 'Alt', color: blue },
  { type: 'pen', name: tr('freehand'), shortcut: 'P', color: '#244987' },
  ...montageTools,
] as const
type Tool = (typeof tools)[number]['type']
const travelTarget = ref<LayerMark>()
const tracing = ref(false)
const fileTarget = ref<LayerMark>()
const layers = computed(() => draft.value.marks.filter(isLayer))
const activeLayer = computed(() => (mark.value && isLayer(mark.value) ? mark.value : undefined))
const contour = ref<LayerMark>()
const icons = {
  pen: 'edit',
  arrow: 'trending_flat',
  note: 'north_east',
  start: 'filter_center_focus',
  zoom: 'zoom_in',
  mask: 'gesture',
  split: 'vertical_split',
  pip: 'picture_in_picture_alt',
}
function toggleContour() {
  contour.value = contour.value === activeLayer.value ? undefined : activeLayer.value
}
const layerUpload = ref<HTMLInputElement>()
const layersOpen = ref(false)
function selectLayer(l: Level) {
  if (pointer !== undefined) return
  endText()
  choose()
  selected.value = l ? draft.value.marks.indexOf(l) : -1
  if (l && selected.value < 0) sharedSelection.value = l
  pinned.value = l ?? undefined
  selectOnly.value = true
}
function changeImage(value: ImageLook) {
  remember()
  draft.value.look = { ...draft.value.look, ...value }
}
function patch(layer: LayerMark, change: Partial<Layer>) {
  if (layer.layer.locked && change.locked === undefined && change.hidden === undefined) return
  if (travelTarget.value === layer && (change.hidden || change.locked)) travelTarget.value = undefined
  remember()
  Object.assign(layer.layer, change)
}
const selectedLevel = computed(() => activeLayer.value ?? sharedSelection.value)
const selectedMotif = computed(() => {
  const m = selectedLevel.value
  return m?.type === 'mask' && m.layer.flip ? m : undefined
})
const motifSize = computed(() => {
  const m = selectedMotif.value
  if (!m) return
  return {
    percent: Math.round((m.layer.placement?.scale ?? 1) * 1000) / 10,
    max: Math.round(maxMotifScale(m) * 1000) / 10,
  }
})
function patchRibbon(look: ImageLook, scale?: number) {
  const m = selectedLevel.value
  if (!m || m.layer.locked) return
  // Resetting the look and the scale together should take just one undo.
  patch(m, look)
  if (scale !== undefined && m === selectedMotif.value) setMotifScale(m, scale)
}
const levels = computed(() => panelRows(draft.value, layers.value, composition.value.strips[index]))
function layerLabel(m: LayerMark) {
  return (
    m.layer.name ||
    props.gallery.find((g) => g.image === m.layer.image)?.title ||
    props.scenes.find((s) => s.id === m.layer.source)?.title ||
    tr(m.type)
  )
}
const orderActions = computed(() => {
  const layer = selectedLevel.value
  if (!layer || layer.layer.locked) return []
  const rows = levels.value
  const at = rows.indexOf(layer)
  if (at < 0) return []
  const back = at - rows.length + 1
  return [
    { label: 'bringToFront', icon: 'vertical_align_top', delta: at },
    { label: 'forward', icon: 'arrow_upward', delta: Math.min(1, at) },
    { label: 'backward', icon: 'arrow_downward', delta: Math.max(-1, back) },
    { label: 'sendToBack', icon: 'vertical_align_bottom', delta: back },
  ] as const
})
function order(layer: Level, delta: number) {
  const rows = levels.value.slice()
  const at = rows.indexOf(layer)
  const to = at - delta
  if (layer?.layer.locked || at < 0 || !delta || to < 0 || to >= rows.length) return
  remember()
  rows.splice(at, 1)
  rows.splice(to, 0, layer)
  saveOrder(draft.value, rows)
  selected.value = layer ? draft.value.marks.indexOf(layer) : -1
  menu.value?.hide()
}
function layerAction(l: LayerMark, action: 'wand' | 'travel' | 'upload' | 'delete') {
  if (l.layer.locked) return
  selected.value = draft.value.marks.indexOf(l)
  if (action === 'wand') startWand(undefined, l)
  else if (action === 'travel') travelTarget.value = l
  else if (action === 'upload') {
    fileTarget.value = l
    layerUpload.value?.click()
  } else remove()
  menu.value?.hide()
}
function patchCamera(change: Partial<Cue>) {
  remember()
  draft.value.cameraCue = { ...draft.value.cameraCue, ...change }
}
function changeBlend(e: Event) {
  const input = e.target as HTMLInputElement
  const n = input.valueAsNumber
  if (Number.isFinite(n)) {
    remember()
    draft.value.transitionDuration = clamp(n, 0.01, draft.value.duration)
  }
  input.value = String(transitionTime(draft.value))
}
const wand = ref<{ src: string; image?: string; existing?: LayerMark; crop?: Crop }>()
const wandTool = ref<InstanceType<typeof Wand>>()
function startWand(image?: string, existing?: LayerMark) {
  if (loading.value || pointer !== undefined || existing?.layer.locked) return
  const source = existing?.layer.flip
    ? props.scenes.find((s) => s.id === existing.layer.source)
    : draft.value
  const art = image || (existing?.layer.flip ? existing.layer.image : undefined)
  const src = art ? images[art] : source && sceneImage(source)
  if (!src) return
  endText()
  choose()
  reset()
  galleryOpen.value = false
  wand.value = { src, image, existing, crop: art ? undefined : source?.crop }
}
function endWand(rings?: Point[][]) {
  const settings = wand.value
  if (!settings) return
  reset()
  paint.value = undefined
  wand.value = undefined
  if (!rings?.length) return
  remember()
  const points = rings[0]
  const shape = {
    points,
    rings: rings.slice(1),
    a: [...points[0]] as Point,
    b: [...points.at(-1)!] as Point,
  }
  if (settings.existing) {
    Object.assign(settings.existing, shape)
    selected.value = draft.value.marks.indexOf(settings.existing)
  } else {
    selected.value =
      draft.value.marks.push({
        ...shape,
        id: uuid(),
        type: 'mask',
        color: '#974887',
        width: 3,
        layer: { image: settings.image, flip: !!settings.image },
      }) - 1
  }
}
function wandError() {
  endWand()
  $q.notify({ type: 'negative', message: tr('badImage') })
}
const galleryOpen = ref(false)
const sourceMenu = ref<QMenu>()
const sourceItem = ref<Concept>()
const pendingImage = ref<string>()
const traceImage = computed(() =>
  armed.value === 'mask' && pendingImage.value ? images[pendingImage.value] : undefined,
)
function sourceOptions(item: Concept, e: MouseEvent) {
  sourceItem.value = item
  sourceMenu.value?.show(e)
}
function extract(image: string, type: 'wand' | 'mask') {
  if (type === 'wand') startWand(image)
  else insertSource('mask', image)
}
function insertSource(type: 'mask' | 'pip' | 'split', image = sourceItem.value?.image) {
  if (!image || pointer !== undefined || loading.value) return
  endText()
  choose(type)
  pendingImage.value = image
  galleryOpen.value = false
  if (type === 'mask') reset()
}
const galleryTab = ref<HTMLButtonElement>()
const thumbnails = ref<HTMLElement>()
const latest = computed(() => props.gallery.slice().reverse())
function toggleLayers() {
  galleryOpen.value = false
  layersOpen.value = !layersOpen.value
}
function openGallery() {
  if (pointer === undefined && !menuOpen.value && !props.previewing) galleryOpen.value = true
}
function pickImage(image: string) {
  if (loading.value || pointer !== undefined) return
  endText()
  if (pendingImage.value) choose()
  galleryOpen.value = false
  if (draft.value.image === image) return
  remember()
  replaceBackground(draft.value, image)
}
const background = ref<HTMLImageElement>()
const beforeCrop = ref<Scene>()
let cropDrag: { x: number; y: number; start: Crop } | undefined
function setFraming(mode: 'fill' | 'crop' | 'fit') {
  const img = background.value
  if (!img?.naturalWidth || !img.naturalHeight || loading.value) return
  choose()
  reset()
  if (mode === 'crop') {
    beforeCrop.value = clone(draft.value)
    draft.value.crop ??= fillFrame(img)
  } else {
    remember()
    if (mode === 'fill') draft.value.crop = fillFrame(img)
    else delete draft.value.crop
  }
}
function endCrop(cancel = false) {
  if (!beforeCrop.value) return
  if (pointer !== undefined) cancelDrag()
  if (cancel) draft.value = beforeCrop.value
  else if (JSON.stringify(beforeCrop.value.crop) !== JSON.stringify(draft.value.crop))
    remember(beforeCrop.value)
  beforeCrop.value = undefined
}
async function setFilter(filter: ImageFilter) {
  if (loading.value || filter === (draft.value.filter || 'originalImage')) return
  loading.value = true
  try {
    await prepareFilter(draft.value.image, filter)
    remember()
    if (filter === 'originalImage') delete draft.value.filter
    else draft.value.filter = filter
  } catch (e) {
    $q.notify({ type: 'negative', message: errorText(e) })
  } finally {
    loading.value = false
  }
}
function runPreview() {
  if (loading.value || pointer !== undefined) return
  menu.value?.hide()
  clearKeys()
  galleryOpen.value = false
  emit('preview', editScenes.value)
}
const armed = ref<Tool>()
const selectOnly = ref(false)
const hand = ref(false)
const paint = ref<0 | 1>()
function setPaint(mode: 0 | 1) {
  hand.value = false
  paint.value = paint.value === mode ? undefined : mode
}
function magnify(deltaY: number) {
  const box = viewport.value!.getBoundingClientRect()
  wheel(
    new WheelEvent('wheel', {
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
      deltaY,
    }),
  )
}
const space = ref(false),
  panning = ref(false)
const pressed = ref<Tool>()
const currentTool = computed(() => tools.find((t) => t.type === (pressed.value || armed.value)))
function shortcut(e: KeyboardEvent | PointerEvent): Tool | undefined {
  if (e.ctrlKey || e.metaKey) return e.shiftKey ? 'start' : 'zoom'
  if (e.altKey) return 'note'
  if (e.shiftKey) return 'arrow'
}
// Keep controls bound to the same layer after undo, even in a later scene.
// Store the index in its owning scene, not the combined canvas order.
function ribbonFocus() {
  const m = selectedLevel.value
  if (!ribbonVisible.value || !m) return
  const owner = owners.find((i) => linked.value[i].marks.includes(m)) ?? index
  return { owner, position: editScenes.value[owner].marks.indexOf(m) }
}
const {
  remember: capture,
  step,
  canUndo: localUndo,
  canRedo: localRedo,
} = editHistory(
  () => clone({ scene: draft.value, linked: linked.value, focus: ribbonFocus() }),
  ({ scene, linked: shared, focus }) => {
    draft.value = scene
    linked.value = shared
    const layer = focus && linked.value[focus.owner]?.marks[focus.position]
    sharedSelection.value = layer && isLayer(layer) ? layer : undefined
    travelTarget.value = undefined
    selected.value = focus?.owner === index ? focus.position : -1
  },
)
const canUndo = computed(() => props.remote?.undo ?? localUndo.value)
const canRedo = computed(() => props.remote?.redo ?? localRedo.value)
let scheduled = false
let range: HTMLInputElement | undefined
function completed() {
  if (scheduled) return
  scheduled = true
  // remember() can precede a mutation. Wait for v-model replacements too.
  queueMicrotask(() => {
    scheduled = false
    emit('changed')
  })
}
function record(previous?: Parameters<typeof capture>[0]) {
  if (!props.remote) capture(previous)
  const input = document.activeElement
  if (input instanceof HTMLInputElement && input.type === 'range' && input.matches(':active')) {
    if (range === input) return
    range = input
    function done() {
      range = undefined
      input!.removeEventListener('change', done)
      input!.removeEventListener('blur', done)
      window.removeEventListener('pointerup', done)
      window.removeEventListener('pointercancel', done)
      completed()
    }
    input.addEventListener('change', done)
    input.addEventListener('blur', done)
    window.addEventListener('pointerup', done)
    window.addEventListener('pointercancel', done)
    return
  }
  completed()
}
function remember(previous?: Scene) {
  record(previous ? { scene: previous, linked: clone(linked.value), focus: undefined } : undefined)
}
function undo(redo = false) {
  if (loading.value || pointer !== undefined) return
  if (pendingImage.value) {
    choose()
    return
  }
  if (props.remote) emit('action', redo ? 'redo' : 'undo')
  else {
    step(redo)
    completed()
  }
}
function choose(type?: Tool) {
  hand.value = false
  pendingImage.value = undefined
  pinned.value = undefined
  sharedSelection.value = undefined
  contour.value = undefined
  menu.value?.hide()
  travelTarget.value = undefined
  selectOnly.value = false
  armed.value = type
  selected.value = -1
}
function toggleSelection() {
  if (pendingImage.value) choose()
  travelTarget.value = undefined
  menu.value?.hide()
  selectOnly.value = !selectOnly.value
  armed.value = undefined
}
function hit(target: EventTarget | null) {
  if (!(target instanceof Element)) return -1
  const el = target.closest<SVGElement>('[data-mark],[data-pick]')
  return Number(el?.dataset.mark ?? el?.dataset.pick ?? -1)
}

let menuAt: Point = [0, 0]
let menuScroll = 0
function closeMenu() {
  menuOpen.value = false
  if (window.scrollY !== menuScroll) window.scrollTo({ top: menuScroll, behavior: 'instant' })
}
function context(event: Event) {
  const e = event as MouseEvent | TouchEvent
  cancelDrag()
  pendingImage.value = undefined
  travelTarget.value = undefined
  menuScroll = window.scrollY
  menuAt = point('touches' in e ? e.touches[0] : e)
  pinned.value = undefined
  const idx = hit(e.target)
  const target = canvasMarks.value[idx]
  if (target && !target.layer?.locked) {
    if (idx < draft.value.marks.length) selected.value = idx
    else if (isLayer(target)) sharedSelection.value = target
  }
  armed.value = undefined
  menuOpen.value = true
}
const input = ref<HTMLInputElement>()
const editing = ref(false)
const textStyle = computed(() => {
  if (!mark.value) return {}
  const [x, y] = project(mark.value.a)
  const size = clamp(((32 + mark.value.width * 2) * scale.value) / 12.8, 2, 4)
  return {
    left: clamp(x, 0, 66) + '%',
    top: clamp(y - size * 1.6, 0, 91) + '%',
    color: mark.value.color,
    fontSize: 'max(16px,' + size + 'cqw)',
  }
})
let beforeText: Scene
function ribbonText() {
  choose()
  const rect = viewport.value!.getBoundingClientRect()
  menuAt = point({ clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 })
  editText(true)
}
function editText(insert: boolean) {
  menu.value?.hide()
  beforeText = clone(draft.value)
  if (insert) {
    const at: Point = [menuAt[0], Math.max(menuAt[1], 42)]
    selected.value =
      draft.value.marks.push({
        id: uuid(),
        type: 'text',
        a: at,
        b: at,
        text: '',
        color: red,
        width: 4,
      }) - 1
  }
  editing.value = true
  nextTick(() => {
    input.value?.focus({ preventScroll: true })
    input.value?.select()
  })
}
function endText(cancel = false) {
  if (!editing.value) return
  editing.value = false
  if (cancel || !mark.value?.text?.trim()) {
    draft.value = beforeText
    selected.value = -1
  } else if (mark.value.text !== beforeText.marks[selected.value]?.text) {
    const text = viewport.value?.querySelector<SVGTextElement>(
      '[data-mark="' + selected.value + '"] text',
    )
    const left = clamp(mark.value.a[0], 0, Math.max(0, 1278 - (text?.getComputedTextLength() || 0)))
    mark.value.a[0] = mark.value.b[0] = left
    remember(beforeText)
  }
}
function doubleClick(e: MouseEvent) {
  if (wand.value || props.previewing || beforeCrop.value) return
  selected.value = hit(document.elementFromPoint(e.clientX, e.clientY))
  if (selected.value >= draft.value.marks.length) selected.value = -1
  if (mark.value?.type === 'text') editText(false)
}

// Shared windows live on a private copy of their first shot. Dragging one
// must preserve the owner's timing and participate in the editor history.
const windows = computed(() => {
  if (
    !layersOpen.value ||
    armed.value ||
    mark.value ||
    sharedSelection.value?.type === 'mask' ||
    tracing.value
  )
    return []
  return composition.value.strips[index].flatMap(({ mark: m, owner, last }) => {
    if (
      !m ||
      owner === index ||
      m.type !== 'pip' ||
      m.layer.hidden ||
      m.layer.locked ||
      (m.layer.behind && m.layer.source === draft.value.id)
    )
      return []
    const { x, y, w, h } = shapeBox(m)
    const source = m.layer.behind ? draft.value : editScenes.value.find((s) => s.id === m.layer.source)
    const transform =
      (m.layer.behind ? '' : svgLook(m.layer, x + w / 2, y + h / 2) || '') +
      (svgLook(source?.look, x + w / 2, y + h / 2) || '')
    return [{ m, x, y, w, h, transform, range: number(owner) + '–' + number(last) }]
  })
})
let drag: {
  at: Point
  original: Mark
  handle: string
  creating: boolean
  previous: Scene
  shared?: { m: LayerMark; before: Record<number, Scene> }
} | null = null
// Measure in screen coordinates so the pivot stays fixed under zoom and pan,
// including when the pointer leaves the canvas during a captured drag.
const turning = ref<{ cx: number; cy: number; start: number; degrees: number }>()
function direction(e: PointerEvent, cx: number, cy: number) {
  return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
}
let pointer: number | undefined
function start(e: PointerEvent) {
  if ((e.button !== 0 && e.button !== 1) || pointer !== undefined || loading.value) return
  input.value?.blur()
  viewport.value?.focus({ preventScroll: true })
  pointer = e.pointerId
  viewport.value!.setPointerCapture(e.pointerId)
  if (beforeCrop.value && draft.value.crop) {
    cropDrag = { x: e.clientX, y: e.clientY, start: draft.value.crop }
    panning.value = true
    return
  }
  if (e.button === 1 || space.value || (hand.value && scale.value > 1)) {
    panning.value = true
    beginPan(e)
    return
  }
  const at = point(e),
    target = e.target as Element
  if (travelTarget.value) {
    const m = travelTarget.value
    selected.value = draft.value.marks.indexOf(m)
    drag = { at, original: clone(m), handle: 'travel', creating: false, previous: clone(draft.value) }
    m.layer.travel = [at, at]
    travelTarget.value = undefined
    return
  }
  const idx = hit(target)
  const targetMark = canvasMarks.value[idx]
  const window = windows.value[Number(target.getAttribute('data-window') ?? -1)]
  const shared =
    window?.m ??
    (idx >= draft.value.marks.length && targetMark && isLayer(targetMark) ? targetMark : undefined)
  pinned.value = undefined
  sharedSelection.value = undefined
  if (!armed.value && targetMark?.layer?.locked) return
  const handle = target.getAttribute('data-handle') || ''
  if (handle === 'rotate' && targetMark?.layer && !armed.value) {
    const rect = viewport.value!.querySelector('.motif-box')!.getBoundingClientRect()
    const cx = rect.x + rect.width / 2,
      cy = rect.y + rect.height / 2
    turning.value = { cx, cy, start: direction(e, cx, cy), degrees: targetMark.layer.rotation ?? 0 }
  }
  const tool = turning.value ? undefined : shortcut(e)
  if (shared && !armed.value && !tool) {
    selected.value = -1
    sharedSelection.value = shared
    drag = {
      at,
      original: clone(shared),
      handle,
      creating: false,
      previous: clone(draft.value),
      shared: { m: shared, before: clone(linked.value) },
    }
    return
  }
  const type = pendingImage.value
    ? armed.value
    : tool || armed.value || (idx < 0 && !selectOnly.value ? 'pen' : undefined)
  if (!type && idx < 0) {
    selected.value = -1
    return
  }
  const previous = clone(draft.value)
  if (type) {
    // A shot uses a pan vector or a pair of camera crops.
    if (type === 'start' || type === 'zoom' || type === 'arrow') {
      draft.value.marks = draft.value.marks.filter(
        (m) =>
          m.type !== type &&
          m.type !== 'arrow' &&
          !(type === 'arrow' && ['zoom', 'start'].includes(m.type)),
      )
    }
    const color = type === 'pen' ? penColor.value : tools.find((t) => t.type === type)!.color
    const m: Mark = { id: uuid(), type, a: at, b: at, color, width: stroke.value }
    if (type === 'pen') m.points = [at, at]
    if (type === 'pip' || type === 'split' || type === 'mask') {
      const i = props.scenes.findIndex((s) => s.id === draft.value.id)
      const other = props.scenes[i + 1] || props.scenes[i - 1]
      m.layer = { source: other?.id }
      if (!other && props.gallery.length) m.layer = { image: props.gallery[0].image }
      if (pendingImage.value)
        m.layer = { image: pendingImage.value, flip: type === 'mask', fillBox: type === 'pip' }
      if (type === 'mask') {
        m.points = [at]
        tracing.value = true
      }
      m.width = 3
    }
    selected.value = draft.value.marks.push(m) - 1
  } else selected.value = idx
  drag = {
    at,
    original: clone(mark.value),
    handle: type ? '' : handle,
    creating: !!type,
    previous,
  }
}
function move(e: PointerEvent) {
  if (pointer !== e.pointerId) return
  if (cropDrag) {
    const rect = viewport.value!.getBoundingClientRect()
    draft.value.crop = shiftCrop(
      cropDrag.start,
      (e.clientX - cropDrag.x) / rect.width,
      (e.clientY - cropDrag.y) / rect.height,
    )
    return
  }
  if (panning.value) {
    pan(e)
    return
  }
  if (!drag) return
  const m = drag.shared?.m ?? mark.value
  if (!m) return
  if (turning.value && m.layer) {
    const { cx, cy, start } = turning.value
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 3) return
    const base = drag.original.layer?.rotation ?? 0
    const angle = base + direction(e, cx, cy) - start
    // Normalize in tenths of a degree to match the layer controls.
    const tenths = e.shiftKey ? Math.round(angle / 15) * 150 : Math.round(angle * 10)
    const degrees = (((tenths + 5400) % 3600) - 1800) / 10
    turning.value.degrees = degrees
    if (degrees === 0 && drag.original.layer?.rotation === undefined) delete m.layer.rotation
    else m.layer.rotation = degrees
    return
  }
  const p = point(e),
    { at, original: o, handle, creating } = drag
  if (handle === 'travel' && m.layer) {
    m.layer.travel = [at, p]
    return
  }
  if (m.type === 'mask' && creating) {
    const last = m.points!.at(-1)!
    if (Math.hypot(last[0] - p[0], last[1] - p[1]) >= 12) m.points!.push(p)
    m.b = p
    return
  }
  if (handle === 'scale' && isLayer(o)) {
    const { x, y, w, h } = shapeBox(o)
    const radius = ([px, py]: Point) => Math.hypot(px - x - w / 2, py - y - h / 2)
    Object.assign(m, clone(o))
    if (isLayer(m)) sizeMotif(m, radius(p) / Math.max(1, radius(at)))
    return
  }
  if (m.type === 'mask' && handle) {
    const vertex = maskPoints(m)[Number(handle)]
    vertex[0] = p[0]
    vertex[1] = p[1]
    return
  }
  if (m.type === 'pen' && creating) {
    m.points!.push(p)
    return
  }
  if (!creating && !handle) {
    const points = o.type === 'mask' ? maskPoints(o) : [o.a, o.b, ...(o.points || [])]
    const delta = (i: number, max: number) =>
      clamp(
        p[i] - at[i],
        -Math.min(...points.map((t) => t[i])),
        max - Math.max(...points.map((t) => t[i])),
      )
    const dx = delta(0, 1280),
      dy = delta(1, 720)
    const shift = (t: Point): Point => [t[0] + dx, t[1] + dy]
    m.a = shift(o.a)
    m.b = shift(o.b)
    if (o.points) m.points = o.points.map(shift)
    if (o.rings) m.rings = o.rings.map((r) => r.map(shift))
    if (m.type === 'mask' && m.layer?.flip) {
      const placement = o.layer?.placement || { origin: [0, 0], scale: 1 }
      m.layer.placement = { origin: shift(placement.origin), scale: placement.scale }
    }
    if (m.layer && o.layer?.travel) m.layer.travel = [shift(o.layer.travel[0]), shift(o.layer.travel[1])]
    return
  }
  const key = handle === '0' ? 'a' : 'b',
    other = key === 'a' ? m.b : m.a
  if (m.type === 'zoom' || m.type === 'start') {
    const sx = p[0] < other[0] ? -1 : 1,
      sy = p[1] < other[1] ? -1 : 1
    const w = Math.min(
      Math.max(Math.abs(p[0] - other[0]), (Math.abs(p[1] - other[1]) * 16) / 9),
      sx > 0 ? 1280 - other[0] : other[0],
      ((sy > 0 ? 720 - other[1] : other[1]) * 16) / 9,
    )
    m[key] = [other[0] + sx * w, other[1] + (sy * w * 9) / 16]
  } else m[key] = p
}
function cancelDrag() {
  turning.value = undefined
  if (cropDrag) draft.value.crop = cropDrag.start
  cropDrag = undefined
  tracing.value = false
  sharedSelection.value = undefined
  if (drag?.shared) linked.value = drag.shared.before
  else if (drag) draft.value = drag.previous
  if (pointer !== undefined && viewport.value?.hasPointerCapture(pointer))
    viewport.value.releasePointerCapture(pointer)
  drag = null
  pointer = undefined
  panning.value = false
  selected.value = -1
}
function finish(e: PointerEvent) {
  if (e.pointerId !== pointer) return
  turning.value = undefined
  cropDrag = undefined
  pointer = undefined
  panning.value = false
  if (!drag) return
  tracing.value = false
  const { previous, creating, original, shared } = drag
  drag = null
  if (shared) {
    if (JSON.stringify(original) !== JSON.stringify(shared.m))
      record({ scene: previous, linked: shared.before, focus: ribbonFocus() })
    return
  }
  const m = mark.value
  const tooShort =
    m.type === 'mask'
      ? m.points!.length < 3
      : m.type === 'pip'
        ? Math.min(Math.abs(m.a[0] - m.b[0]), Math.abs(m.a[1] - m.b[1])) < 20
        : creating && m.type === 'pen'
          ? m.points!.length <= 2
          : ['arrow', 'note', 'zoom', 'start', 'split'].includes(m.type) &&
            Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1]) < 20
  if (tooShort) {
    draft.value = previous
    selected.value = -1
    return
  }
  if (creating) remember(previous)
  else if (JSON.stringify(m) !== JSON.stringify(original))
    record({ scene: previous, linked: clone(linked.value), focus: ribbonFocus() })
  if (creating && armed.value !== 'pen') {
    armed.value = undefined
    pendingImage.value = undefined
  }
  if (creating && m.type === 'pen') selected.value = -1
}
function wheel(e: WheelEvent) {
  if (pointer !== undefined || editing.value || menuOpen.value) return
  const motif = selectedMotif.value
  if (beforeCrop.value && draft.value.crop)
    draft.value.crop = zoomCrop(draft.value.crop, e, viewport.value!.getBoundingClientRect())
  else if (e.altKey && motif && !motif.layer.locked && !motif.layer.hidden) {
    remember()
    sizeMotif(
      motif,
      Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 500 : 1) * 0.0018),
    )
  } else zoom(e)
}
function remove() {
  travelTarget.value = undefined
  if (!mark.value || mark.value.layer?.locked) return
  remember()
  draft.value.marks.splice(selected.value, 1)
  selected.value = -1
}
function key(e: KeyboardEvent) {
  if (props.previewing || e.isComposing || e.defaultPrevented || e.key === 'F1') return
  if ((e.target as HTMLElement)?.matches('.inline-look input[type=range]') && historyKey(e, undo)) return
  if (
    editing.value ||
    menuOpen.value ||
    (!wand.value &&
      document.querySelector(
        '.q-menu .layer-fields,.q-menu .image-controls,.source-actions,.cutout-picker,.ribbon-popup',
      )) ||
    (e.target as HTMLElement)?.matches('input,textarea')
  )
    return
  if (wand.value) {
    e.preventDefault()
    if (e.key === 'Escape') endWand()
    else if (e.key === 'Enter') wandTool.value?.apply()
    else if (e.key.toLowerCase() === 'i') wandTool.value?.invert()
    else if (historyKey(e, (redo) => wandTool.value?.undo(redo))) return
    else if (e.code === 'Space') space.value = true
    return
  }
  if (beforeCrop.value) {
    if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
      e.preventDefault()
      endCrop(true)
    } else if (e.key === 'Enter' && pointer === undefined) {
      e.preventDefault()
      endCrop()
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      save()
    }
    return
  }
  if (e.key === 'Escape' && galleryOpen.value) {
    galleryOpen.value = false
    galleryTab.value?.focus({ preventScroll: true })
    return
  }
  if (
    e.key === 'Escape' &&
    layersOpen.value &&
    pointer === undefined &&
    !travelTarget.value &&
    !armed.value
  ) {
    layersOpen.value = false
    return
  }
  pressed.value = shortcut(e)
  if (e.code === 'Space') {
    e.preventDefault()
    space.value = true
    return
  }
  if (e.key === 'Escape') {
    if (pointer !== undefined) cancelDrag()
    else if (
      travelTarget.value ||
      armed.value ||
      mark.value ||
      sharedSelection.value ||
      selectOnly.value
    )
      choose()
    else if (scale.value > 1) reset()
    else emit('close')
    return
  }
  if (pointer !== undefined) return
  if (historyKey(e, undo)) return
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    remove()
  }
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase() === 's') {
      e.preventDefault()
      save()
    }
  } else if (e.key.toLowerCase() === 'r' && !e.repeat) runPreview()
  else if (e.key === '0') reset()
  else if (e.key.toLowerCase() === 'v' && !e.repeat) toggleSelection()
  else if (e.key === 'p') choose(armed.value === 'pen' ? undefined : 'pen')
}
function release(e: KeyboardEvent) {
  pressed.value = shortcut(e)
  if (e.code === 'Space') space.value = false
}
function clearKeys() {
  pressed.value = undefined
  space.value = false
}
const loading = ref(false)
async function load(file?: File, layer?: LayerMark) {
  if (!file || wand.value || beforeCrop.value || loading.value || pointer !== undefined) return
  loading.value = true
  try {
    if (file.size > 20000000) throw Error(tr('imageLimit'))
    const url = await dataUrl(file)
    const img = new Image()
    img.src = url
    await img.decode()
    const name = props.uploadImage ? await props.uploadImage(url, file.name) : await addImage(url)
    if (layer) patch(layer, { image: name, source: undefined })
    else {
      remember()
      replaceBackground(draft.value, name)
    }
  } catch (e) {
    $q.notify({ message: errorText(e), type: 'negative' })
  } finally {
    loading.value = false
    if (layerUpload.value) layerUpload.value.value = ''
    if (upload.value) upload.value.value = ''
  }
}
const helpScreen = computed(() => {
  if (wand.value) return 'wand'
  if (beforeCrop.value) return 'crop'
  if (galleryOpen.value) return 'gallery'
  if (travelTarget.value) return 'move'
  if (layersOpen.value && !armed.value) return 'manage'
  switch (armed.value || mark.value?.type) {
    case 'pip':
    case 'split':
      return 'windows'
    case 'mask':
      return 'mask'
    case 'arrow':
    case 'start':
    case 'zoom':
    case 'note':
      return 'camera'
    default:
      return 'editor'
  }
})
function paste(e: ClipboardEvent) {
  if (!props.previewing && e.clipboardData?.files.length) load(e.clipboardData.files[0])
}
onMounted(() => {
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', clearKeys)
  window.addEventListener('paste', paste)
})
onUnmounted(() => {
  window.removeEventListener('keydown', key)
  window.removeEventListener('keyup', release)
  window.removeEventListener('blur', clearKeys)
  window.removeEventListener('paste', paste)
})
function removeImage() {
  remember()
  replaceBackground(draft.value, '')
}
function recolor(c: string) {
  if (mark.value) {
    remember()
    mark.value.color = c
  } else penColor.value = c
}
function resize(v: number | null) {
  if (!v) return
  if (mark.value) {
    remember()
    mark.value.width = v
  } else stroke.value = v
}
function setTransition(t: string) {
  remember()
  draft.value.transition = t
}
const ribbonTabs = computed<Parameters<typeof tr>[0][]>(() => {
  if (wand.value) return ['wand']
  if (beforeCrop.value) return ['cropImage']
  const tabs: Parameters<typeof tr>[0][] = ['edit', 'drawDirection', 'picture', 'montage']
  if (selectedLevel.value) tabs.unshift('selectedLayer')
  return tabs
})
function save() {
  if (loading.value || pointer !== undefined) return
  endText()
  endCrop()
  if (props.remote) {
    queueMicrotask(() => emit('action', 'save'))
    return
  }
  const changed = owners
    .filter((i) => JSON.stringify(linked.value[i]) !== JSON.stringify(props.scenes[i]))
    .map((i) => linked.value[i])
  const local = JSON.stringify(draft.value) !== JSON.stringify(props.scene)
  if (!local && !changed.length) {
    emit('close')
    return
  }
  if (local) draft.value.camera = motion(draft.value.marks)
  emit('save', clone(draft.value), clone(changed))
}

function snapshot(): Draft {
  return clone({ scene: draft.value, linked: linked.value })
}
function busy() {
  return !!(
    scheduled ||
    range ||
    loading.value ||
    editing.value ||
    pointer !== undefined ||
    wand.value ||
    beforeCrop.value ||
    document.querySelector(
      '.layer-panel input:focus, .layer-panel .moving, .q-menu input:not([type=range]):focus, .app-ribbon input:not([type=range]):focus',
    )
  )
}
function accept(value: Draft) {
  if (!props.remote) capture(undefined, true)
  const id = mark.value?.id
  pinned.value =
    sharedSelection.value =
    contour.value =
    travelTarget.value =
    fileTarget.value =
      undefined
  menu.value?.hide()
  draft.value = value.scene
  linked.value = value.linked
  selected.value = id ? value.scene.marks.findIndex((m) => m.id === id) : -1
}
defineExpose({
  apiBusy: () => !!(busy() || pendingImage.value || menuOpen.value),
  runPreview,
  snapshot,
  busy,
  accept,
  step,
  save,
  canUndo,
  canRedo,
})
</script>
<template>
  <Ribbon
    v-if="ribbonVisible"
    :tabs="ribbonTabs"
    :selection="selectedLevel"
    :context="
      [number(index), draft.title, selectedLevel && layerLabel(selectedLevel)]
        .filter(Boolean)
        .join(' · ')
    "
    :can-undo="wand ? !!wandTool?.canUndo : !beforeCrop && canUndo && !loading"
    :can-redo="wand ? !!wandTool?.canRedo : !beforeCrop && canRedo && !loading"
    :preview-label="wand || beforeCrop ? undefined : 'draftPreview'"
    :preview-disabled="loading"
    @step="wand ? wandTool?.undo($event) : undo($event)"
    @preview="runPreview"
    v-slot="{ tab }"
  >
    <template v-if="wand">
      <Cmd icon="invert_colors" :label="tr('invertRegion')" @click="wandTool?.invert()" />
      <Cmd icon="check" :label="tr('apply')" :disabled="!wandTool?.hasMask" @click="wandTool?.apply()" />
      <Cmd icon="close" :label="tr('cancel')" @click="endWand()" />
    </template>
    <template v-else-if="beforeCrop">
      <Cmd icon="crop" :label="tr('applyCrop')" @click="endCrop()" />
      <Cmd icon="close" :label="tr('cancel')" @click="endCrop(true)" />
    </template>
    <template v-else>
      <template v-if="tab === 'selectedLayer' && selectedLevel">
        <ImageControls
          inline
          :look="selectedLevel.layer"
          :size="motifSize"
          :disabled="selectedLevel.layer.locked"
          @patch="patchRibbon"
        />
        <hr />
        <Cmd
          v-for="a in orderActions"
          :key="a.label"
          :data-order="a.label"
          :label="tr(a.label)"
          :icon="a.icon"
          :disabled="!a.delta"
          @click="order(selectedLevel, a.delta)"
        />
        <hr />
        <Cmd icon="layers" :label="tr('layers')">
          <q-list class="ribbon-levels">
            <div class="cue-fields" v-if="!selectedLevel.layer.locked">
              <label
                >{{ tr('layerName')
                }}<input
                  :value="layerLabel(selectedLevel)"
                  maxlength="120"
                  @keydown.enter="($event.target as HTMLInputElement).blur()"
                  @change="
                    patch(selectedLevel, {
                      name: ($event.target as HTMLInputElement).value.trim() || undefined,
                    })
                  "
              /></label>
            </div>

            <q-item
              v-for="(level, i) in levels"
              :key="i"
              :active="level === selectedLevel"
              clickable
              v-close-popup
              @click="selectLayer(level)"
            >
              <q-icon
                :name="
                  !level
                    ? 'image'
                    : level.layer.hidden
                      ? 'visibility_off'
                      : level.layer.locked
                        ? 'lock'
                        : 'layers'
                "
              />
              {{ level ? layerLabel(level) : tr('backgroundLayer') }}
            </q-item>
          </q-list>
        </Cmd>
        <Cmd
          v-for="l in activeLayer ? [activeLayer] : []"
          :key="l.type"
          icon="settings"
          :label="tr('properties')"
          :disabled="l.layer.locked"
          ><LayerFields
            :mark="l"
            :scene="draft"
            :scenes="scenes"
            :gallery="gallery"
            @patch="patch(l, $event)"
            @order="order(l, $event)"
            @remove="layerAction(l, 'delete')"
            @travel="layerAction(l, 'travel')"
            @wand="layerAction(l, 'wand')"
            @upload="layerAction(l, 'upload')"
          />
        </Cmd>
        <template v-if="activeLayer?.type === 'mask' && !activeLayer.layer.locked">
          <Cmd
            v-if="activeLayer.layer.flip"
            icon="polyline"
            :label="tr(contour === activeLayer ? 'moveCutout' : 'editContour')"
            :active="contour === activeLayer"
            @click="toggleContour"
          />
          <Cmd
            icon="auto_fix_high"
            :label="tr('refineMask')"
            @click="layerAction(activeLayer, 'wand')"
          />
        </template>
        <Cmd
          :icon="selectedLevel.layer.hidden ? 'visibility' : 'visibility_off'"
          :label="tr(selectedLevel.layer.hidden ? 'showLayer' : 'hideLayer')"
          @click="patch(selectedLevel, { hidden: !selectedLevel.layer.hidden })"
        />
        <Cmd
          :icon="selectedLevel.layer.locked ? 'lock_open' : 'lock'"
          :label="tr(selectedLevel.layer.locked ? 'unlockLayer' : 'lockLayer')"
          @click="patch(selectedLevel, { locked: !selectedLevel.layer.locked })"
        />
        <Cmd
          v-if="activeLayer"
          icon="delete_outline"
          :label="tr('deleteSelection')"
          :disabled="activeLayer.layer.locked"
          @click="remove"
        />
      </template>
      <template v-else-if="tab === 'edit'">
        <Cmd
          icon="near_me"
          :label="tr(selectOnly ? 'endSelect' : 'select')"
          :active="selectOnly"
          @click="toggleSelection"
        />
        <Cmd icon="layers" :label="tr('layers')" :active="layersOpen" @click="toggleLayers" />
        <Cmd icon="fit_screen" :label="tr('resetView')" :disabled="scale === 1" @click="reset" />
        <Cmd icon="o_gradient" :label="tr('transition')"
          ><q-list
            ><div class="cue-fields" data-help-panel="transition">
              <label
                >{{ tr('transitionTime') }} (s)
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  :max="draft.duration"
                  :value="+transitionTime(draft).toFixed(3)"
                  @change="changeBlend"
                />
              </label>
            </div>
            <q-item
              v-for="t in transitions"
              :key="t"
              clickable
              v-close-popup="2"
              @click="setTransition(t)"
              >{{ term(t) }}<q-icon v-if="draft.transition === t" name="done" /></q-item></q-list
        ></Cmd>
        <Cmd
          v-if="mark?.type === 'text'"
          icon="title"
          :label="tr('editText')"
          @click="editText(false)"
        />
        <Cmd
          icon="delete_outline"
          :label="tr('deleteSelection')"
          :disabled="!mark || mark.layer?.locked"
          @click="remove"
        />
        <Cmd icon="o_menu_book" :label="tr('handbook')" @click="helpTopic = helpScreen" />
        <Cmd icon="close" :label="tr('discard')" @click="emit('close')" />
      </template>
      <template v-else-if="tab === 'drawDirection'">
        <Cmd
          v-for="t in tools.filter((t) => t.shortcut)"
          :key="t.type"
          :icon="icons[t.type]"
          :label="t.name"
          :active="armed === t.type"
          @click="choose(armed === t.type ? undefined : t.type)"
        />
        <Cmd icon="title" :label="tr('addText')" @click="ribbonText" />
        <Cmd v-if="!selectedLevel" icon="palette" :label="tr(mark ? 'lineStyle' : 'penStyle')"
          ><div class="q-pa-md">
            <div class="row q-gutter-sm">
              <button
                v-for="c in palette"
                :key="c"
                class="swatch"
                :title="c"
                :class="{ chosen: c === (mark?.color || penColor) }"
                :style="{ background: c }"
                @click="recolor(c)"
              />
            </div>
            <q-slider
              class="q-mt-sm"
              :model-value="mark?.width || stroke"
              :min="2"
              :max="16"
              :step="1"
              @change="resize"
            />
          </div>
        </Cmd>
        <Cmd
          v-if="draft.marks.some((m) => ['arrow', 'start', 'zoom'].includes(m.type))"
          icon="o_videocam"
          :label="tr('cameraTiming')"
          ><div class="cue-fields" data-help-panel="cue">
            <CueFields
              :cue="draft.cameraCue || {}"
              :duration="draft.duration"
              :pan="draft.marks.some((m) => m.type === 'arrow')"
              @patch="patchCamera"
            /></div
        ></Cmd>
      </template>
      <template v-else-if="tab === 'picture'">
        <Cmd
          icon="image"
          :label="tr(draft.image ? 'replaceImage' : 'loadImage')"
          :disabled="loading"
          @click="upload?.click()"
        />
        <Cmd icon="collections" :label="tr('gallery')" :disabled="!latest.length">
          <q-list
            ><q-item
              v-for="item in latest"
              :key="item.id"
              clickable
              v-close-popup
              @click="pickImage(item.image)"
              ><img
                loading="lazy"
                :src="thumbnailUrl(item.image)"
                width="64"
                height="40"
                style="object-fit: contain"
              />{{ item.title || tr('untitled') }}</q-item
            ></q-list
          >
        </Cmd>
        <template v-if="draft.image">
          <Cmd icon="tune" :label="tr('adjustImage')"
            ><ImageControls class="cue-fields" :look="draft.look" @patch="changeImage"
          /></Cmd>
          <Cmd icon="crop" :label="tr('cropImage')" @click="setFraming('crop')" />
          <Cmd icon="aspect_ratio" :label="tr('fillFrame')" @click="setFraming('fill')" />
          <Cmd
            icon="fit_screen"
            :label="tr('fitImage')"
            :disabled="!draft.crop"
            @click="setFraming('fit')"
          />
          <Cmd icon="filter_b_and_w" :label="tr('filters')" :disabled="loading"
            ><q-list
              ><q-item
                v-for="filter in filters"
                :key="filter"
                clickable
                v-close-popup
                @click="setFilter(filter)"
                >{{ tr(filter)
                }}<q-icon
                  v-if="(draft.filter || 'originalImage') === filter"
                  name="done" /></q-item></q-list
          ></Cmd>
          <Cmd icon="hide_image" :label="tr('removeImage')" @click="removeImage" />
        </template>
      </template>
      <template v-else>
        <Cmd icon="layers" :label="tr('layers')" :active="layersOpen" @click="toggleLayers" />
        <Cmd icon="auto_fix_high" :label="tr('wand')" :disabled="!draft.image" @click="startWand()" />
        <Cmd
          v-for="t in montageTools"
          :key="t.type"
          :icon="icons[t.type]"
          :label="t.name"
          :active="armed === t.type"
          @click="choose(t.type)"
        />
        <Cmd icon="content_cut" :label="tr('traceSource')" :disabled="!latest.length && !draft.image">
          <q-list class="cutout-picker"
            ><div
              v-for="item in [
                ...(draft.image ? [{ image: draft.image, title: tr('backgroundLayer') }] : []),
                ...latest,
              ]"
              :key="item.image + item.title"
              class="cutout-choice"
            >
              <img loading="lazy" :src="thumbnailUrl(item.image)" alt="" />
              <strong>{{ item.title }}</strong>
              <div>
                <button v-close-popup @click="extract(item.image, 'wand')">{{ tr('wand') }}</button>
                <button v-close-popup @click="extract(item.image, 'mask')">
                  {{ tr('manualCutout') }}
                </button>
                <button
                  v-for="t in montageTools.filter((t) => t.type !== 'mask')"
                  :key="t.type"
                  v-close-popup
                  @click="insertSource(t.type, item.image)"
                >
                  {{ t.name }}
                </button>
              </div>
            </div></q-list
          >
        </Cmd>
      </template>
      <hr />
      <Cmd icon="done" :label="tr('done')" :disabled="loading" @click="save" />
    </template>
  </Ribbon>
  <section
    class="editor"
    :data-help-screen="helpScreen"
    :class="{ 'layers-open': layersOpen && !beforeCrop && !wand }"
    ref="panel"
    :inert="previewing"
  >
    <input
      ref="upload"
      hidden
      type="file"
      accept="image/png,image/webp,image/jpeg"
      @change="load(($event.target as HTMLInputElement).files?.[0])"
    />
    <input
      ref="layerUpload"
      hidden
      type="file"
      accept="image/png,image/webp,image/jpeg"
      @change="load(($event.target as HTMLInputElement).files?.[0], fileTarget)"
    />
    <div
      class="drawing"
      ref="viewport"
      tabindex="-1"
      :class="{
        turning: !!turning,
        moving: panning,
        grab: space || (hand && scale > 1) || !!beforeCrop,
        cropping: !!beforeCrop,
        creating: currentTool || travelTarget,
        selecting: selectOnly,
      }"
      @wheel.prevent="wheel"
      @pointerdown.prevent="start"
      @pointermove="move"
      @pointerup="finish"
      @pointercancel="pointer === $event.pointerId && cancelDrag()"
      @lostpointercapture="finish"
      @dblclick="doubleClick"
      @dragover.prevent
      @drop.prevent="load($event.dataTransfer?.files[0])"
    >
      <div class="artwork" :style="{ transform }">
        <Wand
          v-if="wand"
          ref="wandTool"
          :src="wand.src"
          :crop="wand.crop"
          :existing="wand.existing"
          :space="space || (hand && scale > 1)"
          :paint="paint"
          @apply="endWand"
          @error="wandError"
        />
        <template v-else-if="traceImage">
          <img class="trace-source" :src="traceImage" draggable="false" alt="" />
          <Overlay v-if="tracing && mark" :marks="[mark]" />
        </template>
        <template v-else>
          <img
            ref="background"
            v-if="draft.image"
            :src="sceneImage(draft)"
            :style="beforeCrop ? cropStyle(draft.crop) : imageStyle(draft)"
            draggable="false"
            alt=""
          />
          <Overlay
            v-if="!beforeCrop"
            :marks="canvasMarks"
            :selected="tracing ? -1 : sharedSelection ? canvasMarks.indexOf(sharedSelection) : selected"
            :selecting="selectOnly"
            :pinned="!!pinned && pinned === (activeLayer ?? sharedSelection)"
            :contour="!!activeLayer && contour === activeLayer"
          >
            <LayerStack
              v-if="!tracing"
              :scene="composition.frames[index]"
              :scenes="editScenes"
              :pick="pick"
            />
            <g v-for="(win, i) in windows" :key="i" :transform="win.transform">
              <rect
                class="shared-window"
                :data-window="i"
                :x="win.x"
                :y="win.y"
                :width="win.w"
                :height="win.h"
                fill="transparent"
                stroke="#17665e"
                stroke-width="3"
                stroke-dasharray="10 5"
              >
                <title>{{ tr('sharedLayer', { range: win.range }) }}</title>
              </rect>
              <g pointer-events="none" :transform="'translate(' + win.x + ' ' + win.y + ')'">
                <rect width="105" height="31" rx="4" fill="#17665e" />
                <text x="8" y="22" font-size="20" fill="white">✥ {{ win.range }}</text>
              </g>
            </g>
          </Overlay>
        </template>
      </div>
      <output v-if="turning" class="turn-angle">{{ turning.degrees.toLocaleString() }}°</output>
      <input
        v-if="editing && mark?.type === 'text'"
        ref="input"
        id="markText"
        v-model="mark.text"
        :aria-label="tr('effectNote')"
        :style="textStyle"
        @pointerdown.stop
        @dblclick.stop
        @contextmenu.stop
        @blur="!helpTopic && endText()"
        @keydown.enter.stop="!$event.isComposing && endText()"
        @keydown.esc.stop.prevent="endText(true)"
      />
      <q-menu
        v-if="!wand"
        ref="menu"
        class="editor-menu"
        max-height="calc(100dvh - 16px)"
        context-menu
        touch-position
        self="center start"
        no-refocus
        @before-show="context"
        @before-hide="closeMenu"
      >
        <q-list v-if="beforeCrop">
          <q-item clickable v-close-popup @click="endCrop()"
            ><q-icon name="done" />{{ tr('applyCrop') }}</q-item
          >
          <q-item clickable v-close-popup @click="endCrop(true)"
            ><q-icon name="close" />{{ tr('cancel') }}</q-item
          >
        </q-list>
        <q-list v-else>
          <template v-if="selectedLevel && orderActions.length">
            <q-item
              v-for="action in orderActions"
              :key="action.label"
              :data-order="action.label"
              clickable
              :disable="!action.delta"
              @click="order(selectedLevel, action.delta)"
            >
              <q-icon :name="action.icon" />{{ tr(action.label) }}
            </q-item>
            <q-separator />
          </template>
          <q-item clickable @click="toggleSelection">
            <q-icon name="near_me" />{{ selectOnly ? tr('endSelect') : tr('select') }} <q-space /><small
              >V</small
            >
          </q-item>
          <q-item v-for="l in activeLayer ? [activeLayer] : []" clickable class="selected-layer">
            <q-icon name="layers" />{{ tr(l.type) }} · {{ tr('properties') }}<q-space /><q-icon
              name="chevron_right"
            />
            <q-menu anchor="top end" self="top start">
              <LayerFields
                :mark="l"
                :scene="draft"
                :scenes="scenes"
                :gallery="gallery"
                @patch="patch(l, $event)"
                @order="order(l, $event)"
                @remove="layerAction(l, 'delete')"
                @travel="layerAction(l, 'travel')"
                @wand="layerAction(l, 'wand')"
                @upload="layerAction(l, 'upload')"
              />
            </q-menu>
          </q-item>
          <q-item v-if="mark?.type === 'text'" clickable @click="editText(false)"
            ><q-icon name="edit" />{{ tr('editText') }}</q-item
          >
          <q-item clickable @click="editText(true)"><q-icon name="title" />{{ tr('addText') }}</q-item>
          <q-item clickable data-help="camera"
            ><q-icon name="o_draw" />{{ tr('drawDirection') }}<q-space /><q-icon name="chevron_right" />
            <q-menu anchor="top end" self="top start">
              <q-list data-help-panel="camera">
                <q-item
                  v-for="t in tools.filter((tool) => !!tool.shortcut)"
                  :key="t.type"
                  clickable
                  v-close-popup="2"
                  @click="choose(t.type)"
                >
                  <q-icon
                    :style="{ color: t.color }"
                    :name="
                      t.type === 'pen'
                        ? 'edit'
                        : t.type === 'arrow'
                          ? 'trending_flat'
                          : t.type === 'note'
                            ? 'north_east'
                            : t.type === 'start'
                              ? 'zoom_out'
                              : 'zoom_in'
                    "
                  />
                  {{ t.name }}<q-space /><small>{{ t.shortcut }}</small>
                </q-item>
                <q-item clickable v-close-popup="2" @click="choose()"
                  ><q-icon name="near_me" />{{ tr('automatic') }}</q-item
                >
              </q-list>
            </q-menu>
          </q-item>
          <q-item clickable class="montage-menu" data-help="layers">
            <q-icon name="layers" />{{ tr('montage') }}<q-space /><q-icon name="chevron_right" />
            <q-menu anchor="top end" self="top start"
              ><q-list data-help-panel="layers">
                <q-item
                  v-for="t in montageTools"
                  clickable
                  v-close-popup="2"
                  :data-tool="t.type"
                  :data-help="t.type === 'mask' ? 'mask' : 'windows'"
                  @click="choose(t.type)"
                >
                  <q-icon
                    :name="
                      t.type === 'split'
                        ? 'vertical_split'
                        : t.type === 'pip'
                          ? 'picture_in_picture_alt'
                          : 'gesture'
                    "
                  />{{ t.name }}
                </q-item>
                <q-item
                  v-if="draft.image"
                  clickable
                  v-close-popup="2"
                  data-tool="wand"
                  data-help="wand"
                  @click="startWand()"
                  ><q-icon name="auto_fix_high" />{{ tr('wand') }}</q-item
                >
                <q-separator v-if="layers.length" />
                <q-item v-for="(l, k) in layers" :disable="l.layer.locked" clickable class="layer-row">
                  <q-icon :name="l.layer.hidden ? 'visibility_off' : 'layers'" />{{ number(k) }} ·
                  {{ l.layer.name || tr(l.type) }}<q-space /><q-icon name="chevron_right" />
                  <q-menu anchor="top end" self="top start">
                    <LayerFields
                      :mark="l"
                      :scene="draft"
                      :scenes="scenes"
                      :gallery="gallery"
                      @patch="patch(l, $event)"
                      @order="order(l, $event)"
                      @remove="layerAction(l, 'delete')"
                      @travel="layerAction(l, 'travel')"
                      @wand="layerAction(l, 'wand')"
                      @upload="layerAction(l, 'upload')"
                    />
                  </q-menu>
                </q-item> </q-list
            ></q-menu>
          </q-item>
          <q-item
            v-if="draft.marks.some((m) => ['arrow', 'start', 'zoom'].includes(m.type))"
            clickable
            class="camera-menu"
            data-help="cue"
          >
            <q-icon name="o_videocam" />{{ tr('cameraTiming') }}<q-space /><q-icon
              name="chevron_right"
            />
            <q-menu anchor="top end" self="top start"
              ><div class="cue-fields" data-help-panel="cue">
                <CueFields
                  :cue="draft.cameraCue || {}"
                  :duration="draft.duration"
                  :pan="draft.marks.some((m) => m.type === 'arrow')"
                  @patch="patchCamera"
                /></div
            ></q-menu>
          </q-item>
          <q-item clickable v-close-popup @click="runPreview"
            ><q-icon name="play_arrow" />{{ tr('draftPreview') }}<q-space /><small>R</small></q-item
          >
          <q-item v-if="!selectedLevel" clickable
            ><q-icon name="o_palette" />{{ mark ? tr('lineStyle') : tr('penStyle') }}<q-space /><q-icon
              name="chevron_right"
            />
            <q-menu anchor="top end" self="top start">
              <div class="q-pa-md">
                <div class="row q-gutter-sm">
                  <button
                    v-for="c in palette"
                    :key="c"
                    class="swatch"
                    :title="c"
                    :class="{ chosen: c === (mark?.color || penColor) }"
                    :style="{ background: c }"
                    @click="recolor(c)"
                  />
                </div>
                <q-slider
                  class="q-mt-sm"
                  :model-value="mark?.width || stroke"
                  :min="2"
                  :max="16"
                  :step="1"
                  @change="resize"
                />
              </div>
            </q-menu>
          </q-item>
          <q-item v-if="mark" clickable v-close-popup @click="remove"
            ><q-icon name="o_delete" />{{ tr('deleteSelection') }}<q-space /><small>{{
              tr('del')
            }}</small></q-item
          >
          <q-separator />
          <q-item clickable v-close-popup :disable="loading" @click="upload?.click()"
            ><q-icon name="o_image" />{{ draft.image ? tr('replaceImage') : tr('loadImage') }}</q-item
          >
          <template v-if="draft.image">
            <q-item clickable data-help="look" class="adjust-image">
              <q-icon name="tune" />{{ tr('adjustImage') }}<q-space /><q-icon name="chevron_right" />
              <q-menu anchor="top end" self="top start">
                <ImageControls class="cue-fields" :look="draft.look" @patch="changeImage" />
              </q-menu>
            </q-item>
            <q-item clickable data-help="crop" :disable="loading" @click="setFraming('crop')"
              ><q-icon name="crop" />{{ tr('cropImage') }}</q-item
            >
            <q-item clickable data-help="crop" :disable="loading" @click="setFraming('fill')"
              ><q-icon name="aspect_ratio" />{{ tr('fillFrame') }}</q-item
            >
            <q-item v-if="draft.crop" clickable :disable="loading" @click="setFraming('fit')"
              ><q-icon name="fit_screen" />{{ tr('fitImage') }}</q-item
            >
            <q-item clickable :disable="loading" class="filter-menu" data-help="crop">
              <q-icon name="o_filter_b_and_w" />{{ tr('filters') }}<q-space /><q-icon
                name="chevron_right"
              />
              <q-menu anchor="top end" self="top start">
                <q-list>
                  <q-item
                    v-for="filter in filters"
                    :key="filter"
                    :data-filter="filter"
                    data-help-panel="crop"
                    clickable
                    v-close-popup="2"
                    @click="setFilter(filter)"
                  >
                    {{ tr(filter) }}<q-space /><q-icon
                      v-if="(draft.filter || 'originalImage') === filter"
                      name="done"
                    />
                  </q-item>
                </q-list>
              </q-menu>
            </q-item>
          </template>
          <q-item v-if="draft.image" clickable v-close-popup :disable="loading" @click="removeImage"
            ><q-icon name="o_hide_image" />{{ tr('removeImage') }}</q-item
          >
          <q-item clickable data-help="transition"
            ><q-icon name="o_gradient" />{{ tr('transition') }}<q-space /><q-icon name="chevron_right" />
            <q-menu anchor="top end" self="top start"
              ><q-list>
                <div class="cue-fields" data-help-panel="transition">
                  <label
                    >{{ tr('transitionTime') }} (s)
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      :max="draft.duration"
                      :value="+transitionTime(draft).toFixed(3)"
                      @change="changeBlend"
                    />
                  </label>
                </div>
                <q-item
                  v-for="t in transitions"
                  :key="t"
                  clickable
                  v-close-popup="2"
                  @click="setTransition(t)"
                  >{{ term(t) }}<q-icon v-if="draft.transition === t" name="done"
                /></q-item> </q-list
            ></q-menu>
          </q-item>
          <q-separator />
          <q-item clickable v-close-popup :disable="!canUndo" @click="undo()"
            ><q-icon name="undo" />{{ tr('undo') }}<q-space /><small>{{ tr('undoKey') }}</small></q-item
          >
          <q-item clickable v-close-popup :disable="!canRedo" @click="undo(true)"
            ><q-icon name="redo" />{{ tr('redo') }}<q-space /><small>{{ tr('redoKey') }}</small></q-item
          >
          <q-item clickable v-close-popup :disable="scale === 1" @click="reset"
            ><q-icon name="fit_screen" />{{ tr('resetView') }}<q-space /><small>0</small></q-item
          >
          <q-item clickable v-close-popup @click="emit('close')"
            ><q-icon name="close" />{{ tr('discard') }}</q-item
          >
          <q-item clickable v-close-popup class="open-handbook" @click="helpTopic = helpScreen">
            <q-icon name="o_menu_book" />{{ tr('handbook') }}<q-space /><small>F1</small>
          </q-item>
        </q-list>
      </q-menu>
    </div>
    <aside
      v-show="!beforeCrop && !wand"
      class="gallery-drawer"
      :aria-label="tr('gallery') + ' / ' + tr('layers')"
      @pointerleave="$event.pointerType === 'mouse' && (galleryOpen = false)"
      @focusout="
        !($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node | null) &&
        (galleryOpen = false)
      "
      @keydown.enter.stop
      @keydown.space.stop
    >
      <div class="edge-tabs">
        <button
          v-if="gallery.length"
          ref="galleryTab"
          class="edge-tab gallery-tab"
          :aria-expanded="galleryOpen"
          :title="tr('useConcept')"
          @pointerenter="$event.pointerType === 'mouse' && openGallery()"
          @click="
            galleryOpen && ($event as PointerEvent).pointerType !== 'mouse'
              ? (galleryOpen = false)
              : openGallery()
          "
          @wheel.prevent="thumbnails?.scrollBy(0, $event.deltaY * ($event.deltaMode ? 16 : 1))"
        >
          <q-icon name="o_photo_library" />{{ tr('gallery') }}
        </button>
        <button
          class="edge-tab layers-tab"
          :aria-expanded="layersOpen && !galleryOpen"
          @pointerenter="$event.pointerType === 'mouse' && (galleryOpen = false)"
          @click="toggleLayers"
        >
          <q-icon name="layers" />{{ tr('layers') }}
        </button>
      </div>
      <LayerPanel
        v-if="layersOpen"
        v-show="!galleryOpen"
        :layers="layers"
        :strips="composition.strips[index]"
        :active="activeLayer"
        :shared="sharedSelection"
        :contour="!!activeLayer && contour === activeLayer"
        @contour="toggleContour"
        @extract="extract"
        :scene="draft"
        :scenes="editScenes"
        :gallery="gallery"
        @close="layersOpen = false"
        @create="choose"
        @select="selectLayer"
        @order="order"
        @patch="patch"
        @adjust="changeImage"
        @action="layerAction"
      />
      <div v-show="galleryOpen" class="gallery-strip" ref="thumbnails">
        <button
          v-for="item in latest"
          :key="item.id"
          :aria-pressed="item.image === draft.image"
          :title="item.video ? credit(item.video) : item.title"
          :disabled="loading"
          @contextmenu.prevent="sourceOptions(item, $event)"
          @click="pickImage(item.image)"
        >
          <img :src="thumbnailUrl(item.image)" alt="" loading="lazy" draggable="false" />
          <span><q-icon v-if="item.video" name="movie" /> {{ item.title || tr('untitled') }}</span>
          <q-icon v-if="item.image === draft.image" class="selected" name="done" />
        </button>
      </div>
      <q-menu ref="sourceMenu" no-parent-event touch-position self="center start" no-refocus>
        <q-list class="source-actions">
          <q-item
            clickable
            v-close-popup
            data-source-tool="wand"
            data-help="wand"
            @click="startWand(sourceItem?.image)"
          >
            <q-icon name="auto_fix_high" />{{ tr('wand') }}</q-item
          >
          <q-item
            v-for="tool in montageTools"
            :key="tool.type"
            clickable
            v-close-popup
            :data-source-tool="tool.type"
            :data-help="tool.type === 'mask' ? 'mask' : 'windows'"
            @click="insertSource(tool.type)"
          >
            <q-icon
              :name="
                tool.type === 'mask'
                  ? 'gesture'
                  : tool.type === 'pip'
                    ? 'picture_in_picture_alt'
                    : 'vertical_split'
              "
            />
            {{ tool.type === 'mask' ? tr('traceSource') : tool.name }}
          </q-item>
        </q-list>
      </q-menu>
    </aside>
    <div v-if="remote" class="touch-tools">
      <button :title="tr('zoomIn')" @click="magnify(-125)"><q-icon name="zoom_in" /></button>
      <button :title="tr('zoomOut')" @click="magnify(125)"><q-icon name="zoom_out" /></button>
      <button
        v-if="!beforeCrop"
        :title="tr('panView')"
        :disabled="scale === 1"
        :aria-pressed="hand && scale > 1"
        @click="hand = !hand"
      >
        <q-icon name="pan_tool" />
      </button>
      <template v-if="wand">
        <button
          v-for="mode in [1, 0] as const"
          :key="mode"
          :title="tr(mode ? 'lanPaint' : 'lanErase')"
          :aria-pressed="paint === mode"
          @click="setPaint(mode)"
        >
          <q-icon :name="mode ? 'brush' : 'remove_circle_outline'" />
        </button>
      </template>
    </div>
    <footer v-if="wand" class="wand-footer">
      <RibbonToggle />
      <span class="wand-readout"
        ><q-icon name="auto_fix_high" /> {{ tr('tolerance') }} {{ wandTool?.tolerance }}</span
      >
      <span class="wand-help">{{ tr('wandHelp') }}</span>
      <HistoryButtons
        :can-undo="!!wandTool?.canUndo"
        :can-redo="!!wandTool?.canRedo"
        @step="wandTool?.undo($event)"
      />
      <button class="invert-region" :title="tr('invertRegion') + ' · I'" @click="wandTool?.invert()">
        <q-icon name="invert_colors" />
      </button>
      <button :title="tr('cancel')" @click="endWand()"><q-icon name="close" /></button>
      <button class="apply-region" :disabled="!wandTool?.hasMask" @click="wandTool?.apply()">
        <q-icon name="done" />{{ tr('apply') }}
      </button>
    </footer>
    <footer v-else>
      <RibbonToggle />
      <span v-if="!beforeCrop" class="caption">{{ scene.title || tr('newScene') }}</span>
      <span v-if="scale > 1" class="scale">{{ Math.round(scale * 100) }} %</span>
      <div class="legend">
        <span v-if="beforeCrop" class="selection-tip">{{ tr('cropHelp') }}</span>
        <span v-else-if="loading">{{ tr('loadingImage') }}</span>
        <span v-else-if="editing">{{ tr('textHelp') }}</span>
        <span v-else-if="space || panning">{{ tr('panView') }}</span>
        <span v-else-if="travelTarget" class="selection-tip">{{ tr('drawTravel') }}</span>
        <span v-else-if="armed === 'mask'" class="selection-tip">{{ tr('traceMask') }}</span>
        <span v-else-if="currentTool" :style="{ color: currentTool.color }"
          >{{ currentTool.name }} · {{ tr('drag') }}</span
        >
        <span
          v-else-if="layersOpen && activeLayer?.type === 'mask' && activeLayer.layer.flip"
          class="selection-tip"
          >{{ tr(contour === activeLayer ? 'editContour' : 'moveMotif') }}</span
        >
        <button
          v-else-if="activeLayer?.type === 'mask' && activeLayer.layer.flip"
          class="selection-tip contour-switch"
          :aria-pressed="contour === activeLayer"
          @click="toggleContour"
        >
          <q-icon :name="contour === activeLayer ? 'open_with' : 'polyline'" />{{
            tr(contour === activeLayer ? 'moveCutout' : 'editContour')
          }}
        </button>
        <span v-else-if="activeLayer" class="selection-tip"
          >{{ tr(activeLayer.type) }} · {{ tr('layerHelp') }}</span
        >
        <span v-else-if="selectOnly" class="selection-tip">
          {{ mark || sharedSelection ? tr('selected') : tr('selectHelp') }} · {{ tr('exitSelect') }}
        </span>
        <template v-else-if="scale > 1">{{ tr('viewHelp') }}</template>
        <template v-else>
          <span class="red">{{ tr('panHelp') }}</span>
          <span class="green">{{ tr('zoomHelp') }}</span>
          <span class="blue">{{ tr('noteHelp') }}</span>
          <span>{{ tr('contextHelp') }}</span>
        </template>
      </div>
      <HistoryButtons
        v-if="!beforeCrop"
        :can-undo="canUndo && !loading"
        :can-redo="canRedo && !loading"
        @step="undo"
      />
      <button
        class="cancel-edit"
        :title="beforeCrop ? tr('cancel') : tr('discard')"
        @click="beforeCrop ? endCrop(true) : emit('close')"
      >
        {{ tr('cancel') }}
      </button>
      <button v-if="beforeCrop" class="accept-crop" @click="endCrop()">
        <q-icon name="crop" /> {{ tr('applyCrop') }}
      </button>
      <button class="done" :disabled="loading" :title="tr('done') + ' · Ctrl + S'" @click="save">
        <q-icon name="done" />{{ tr('done') }}
      </button>
    </footer>
  </section>
</template>
<style scoped>
.touch-tools {
  display: none;
}
@media (any-pointer: coarse) {
  .touch-tools {
    display: flex;
    flex-direction: column;
    position: absolute;
    left: 0;
    top: 12px;
    background: #e4efe9;
    color: #17554c;
    border-radius: 0 6px 6px 0;
    overflow: hidden;
  }
  .touch-tools button {
    height: 40px;
    width: 34px;
    font-size: 21px;
  }
  .touch-tools button[aria-pressed='true'] {
    background: #196859;
    color: white;
  }
  .touch-tools button:disabled {
    opacity: 0.4;
  }
  .editor:has(.touch-tools) .drawing {
    max-width: calc(100% - 72px);
  }
  .editor:has(.touch-tools) .wand-help {
    display: none;
  }
}

.wand-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
}
.wand-footer .q-icon {
  font-size: 18px;
}
.wand-footer button {
  font: inherit;
  white-space: nowrap;
}
.wand-footer button:disabled {
  opacity: 0.42;
}
.wand-readout {
  font-weight: bold;
  white-space: nowrap;
}
.wand-help {
  flex: 1;
  min-width: 190px;
  line-height: 1.28;
}

.editor {
  grid-column: 1/-1;
  width: min(100%, var(--sheet-width, 86vw));
  position: sticky;
  left: 0;
  justify-self: start;
  align-self: start;
  padding: 12px 0 0;
}
.drawing,
footer {
  width: min(
    98%,
    max(380px, (100dvh - var(--ribbon-height) - min(var(--row-height, 25dvh), 38dvh) - 87px) * 16 / 9)
  );
  margin: auto;
}
.editor:has(.gallery-drawer) .drawing {
  max-width: calc(100% - 72px);
}
.editor {
  --layers-width: clamp(236px, 21vw, 300px);
}
@media (min-width: 930px) {
  .editor.layers-open {
    padding-right: calc(var(--layers-width) + 35px);
  }
  .editor.layers-open .drawing {
    max-width: 96%;
  }
}
.edge-tabs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 100%;
}
.edge-tabs .edge-tab {
  min-height: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.edge-tabs .layers-tab {
  background-color: #dbeae7;
}
.edge-tabs .layers-tab[aria-expanded='true'] {
  background-color: #b6d6cc;
}
.gallery-drawer {
  position: absolute;
  right: 0;
  top: 12px;
  bottom: 48px;
  display: flex;
  align-items: center;
  flex-direction: row-reverse;
  z-index: 1;
}
.edge-tab {
  display: flex;
  align-items: center;
  gap: 7px;
  writing-mode: vertical-rl;
  padding: 12px 5px;
  width: 34px;
  font: 16px/1.35 var(--hand);
  white-space: nowrap;
  color: #33332e;
  background: #fff3bd url(/grain.svg);
  border: 1px solid #827a60;
  border-right: 0;
  border-radius: 6px 0 0 6px;
}
.edge-tab .q-icon {
  writing-mode: horizontal-tb;
  font-size: 19px;
}
.edge-tab[aria-expanded='true'] {
  background-color: #ffe797;
}
.gallery-strip {
  height: 100%;
  width: clamp(162px, 17vw, 244px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px;
  background: var(--paper) url(/grain.svg);
  border: 1px solid var(--rule);
  box-shadow: -4px 4px 13px #32291226;
  scrollbar-width: thin;
}
.gallery-strip button {
  display: block;
  width: 100%;
  position: relative;
  border: 1px solid #b5b3aa;
}
.gallery-strip button + button {
  margin-top: 10px;
}
.gallery-strip button:hover,
.gallery-strip button:focus-visible,
.gallery-strip button[aria-pressed='true'] {
  outline: 2px solid var(--red);
  outline-offset: -1px;
  background: #fff4cf;
}
.gallery-strip img {
  display: block;
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: contain;
}
.gallery-strip span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  padding: 3px 5px;
}
.gallery-strip .selected {
  position: absolute;
  top: 3px;
  right: 3px;
  background: var(--red);
  color: white;
  font-size: 18px;
  border-radius: 50%;
}
.drawing {
  position: relative;
  container-type: inline-size;
  overflow: hidden;
  aspect-ratio: 16/9;
  background: #fff;
  outline: 1px solid var(--rule);
  touch-action: none;
  user-select: none;
  cursor: crosshair;
  mix-blend-mode: multiply;
}
.artwork {
  position: absolute;
  inset: 0;
  transform-origin: top left;
}
.artwork img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}
.drawing.selecting:not(.creating, .grab, .moving) {
  cursor: default;
}
.drawing.selecting:not(.creating, .grab, .moving) :deep(g[data-mark]:hover) {
  filter: drop-shadow(0 0 3px #1872ef);
}
.drawing :deep(g[data-mark].selected-mark) {
  filter: drop-shadow(0 0 2px white) drop-shadow(0 0 4px #1872ef) !important;
}
.drawing:not(.creating, .grab, .moving) :deep(g[data-pick]),
.drawing:not(.creating, .grab, .moving) :deep(g[data-mark]) {
  cursor: move;
}
.drawing:not(.creating, .grab, .moving) :deep(circle) {
  cursor: crosshair;
}
.shared-window {
  cursor: move;
}
.drawing :deep(circle[data-handle='scale']) {
  cursor: nwse-resize !important;
}
.drawing :deep(circle[data-handle='rotate']) {
  cursor: grab !important;
}
.drawing.turning {
  cursor: grabbing !important;
}
.turn-angle {
  pointer-events: none;
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  border-radius: 6px;
  background: #13564f;
  color: white;
  font: 600 16px / 1.4 sans-serif;
  font-variant-numeric: tabular-nums;
}
.contour-switch {
  cursor: pointer;
  height: 100%;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  pointer-events: auto;
}
.drawing.cropping::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to right, transparent calc(100% - 1px), #fff9 0) 0 0 / 33.333333% 100%,
    linear-gradient(to bottom, transparent calc(100% - 1px), #fff9 0) 0 0 / 100% 33.333333%;
  box-shadow: inset 0 0 0 2px var(--red);
}
.accept-crop {
  font: 17px var(--hand);
  color: var(--red);
}
.drawing.grab {
  cursor: grab;
}
.drawing.moving {
  cursor: grabbing;
}
#markText {
  position: absolute;
  background: var(--paper);
  border: 0;
  border-bottom: 1px solid;
  outline: none;
  padding: 0;
  line-height: 1;
  font: bold 20px sans-serif;
  width: 34%;
  user-select: text;
}
footer {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  min-height: 48px;
}
.caption,
.done {
  font: 400 19px var(--hand);
}
.caption {
  max-width: 28%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scale {
  font: 12px var(--mono);
  white-space: nowrap;
}
.legend {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 10px;
  font-size: 12px;
  color: #66655f;
}
.red {
  color: #bb352c;
}
.green {
  color: #14744c;
}
.blue {
  color: #2158ae;
}
.done {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  background: #22685e;
  color: white;
  padding: 4px 11px;
  border-radius: 6px;
  white-space: nowrap;
}
.cancel-edit {
  font-size: 13px;
  padding: 7px;
  white-space: nowrap;
  color: #703c39;
}
.cancel-edit:hover {
  background: #eededa;
  border-radius: 6px;
}
.done:hover {
  text-decoration: underline;
}
.swatch {
  width: 23px;
  height: 23px;
  border: 1px solid #0002;
  border-radius: 50%;
  cursor: pointer;
}
.chosen {
  outline: 2px solid #728198;
  outline-offset: 2px;
}
small {
  color: #797b84;
}
@media (max-width: 980px) {
  .legend {
    display: none;
  }
  .legend:has(.selection-tip) {
    display: flex;
  }
  footer:has(.selection-tip) .caption {
    display: none;
  }
  .caption {
    max-width: 55%;
  }
}
</style>
