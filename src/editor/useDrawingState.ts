import { useCanvasLayers } from './canvas/useCanvasLayers'
import type Wand from './masks/Wand.vue'
import { tr } from '@/app/i18n'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useQuasar, type QMenu } from 'quasar'
import { type Mark, type Point, type Scene, type Concept } from '@/project/model'
import { images } from '@/project/storage/images'
import { useViewport } from './canvas/viewport'
import { maxMotifScale } from '@/project/layers/geometry'
import { isLayer, layerTypes, type LayerMark } from '@/project/layers/effects'
import { type Crop } from '@/media/images/crop'
import type { Bindings } from './bindings'
export type Tool =
  'arrow' | 'zoom' | 'start' | 'note' | 'pen' | import('@/project/layers/effects').LayerType
/**
 * Initialize a private editing session.
 * @param dependencies - Input scenes, draft model and parent event callbacks.
 * @returns Drawing tools, layer selection, gesture state and element references.
 */
export function useDrawingState(dependencies: Bindings) {
  const { props, draft } = dependencies
  const gesture = {
    cropDrag: undefined as { x: number; y: number; start: Crop } | undefined,
    scheduled: false,
    range: undefined as HTMLInputElement | undefined,
    drag: null as {
      at: Point
      original: Mark
      handle: string
      creating: boolean
      previous: Scene
      shared?: { m: LayerMark; before: Record<number, Scene> }
    } | null,
    pointer: undefined as number | undefined,
  }
  const $q = useQuasar()
  const { index, owners, linked, editScenes, composition, canvasMarks, sharedSelection, pick } =
    useCanvasLayers(dependencies)
  // A deliberate selection in the list can still reach a completely covered figure.
  const pinned = ref<LayerMark>()
  const panel = ref<HTMLElement>()
  let dimensions: ResizeObserver
  onMounted(() => {
    const root = panel.value!
    const row = root.previousElementSibling!
    const sheet = root.closest('.sheet')!
    /**
     * Match the editor layout to the current row and sheet width.
     * @returns Nothing.
     */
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
  const montageTools = layerTypes.map((type) => ({
    type,
    name: tr(type),
    shortcut: '',
    color: '#974887',
  }))
  const tools = [
    { type: 'arrow', name: tr('pan'), shortcut: tr('shift'), color: red },
    { type: 'zoom', name: tr('targetFrame'), shortcut: tr('ctrl'), color: green },
    { type: 'start', name: tr('startFrame'), shortcut: tr('ctrlShift'), color: green },
    { type: 'note', name: tr('noteArrow'), shortcut: 'Alt', color: blue },
    { type: 'pen', name: tr('freehand'), shortcut: 'P', color: '#244987' },
    ...montageTools,
  ] as const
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
  /**
   * Toggle contour editing for the selected layer.
   * @returns Nothing.
   */
  function toggleContour() {
    contour.value = contour.value === activeLayer.value ? undefined : activeLayer.value
  }
  const layerUpload = ref<HTMLInputElement>()
  const layersOpen = ref(false)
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
  const wand = ref<{ src: string; image?: string; existing?: LayerMark; crop?: Crop }>()
  const wandTool = ref<InstanceType<typeof Wand>>()
  const galleryOpen = ref(false)
  const sourceMenu = ref<QMenu>()
  const sourceItem = ref<Concept>()
  const pendingImage = ref<string>()
  const traceImage = computed(() =>
    armed.value === 'mask' && pendingImage.value ? images[pendingImage.value] : undefined,
  )
  const galleryTab = ref<HTMLButtonElement>()
  const thumbnails = ref<HTMLElement>()
  const latest = computed(() => props.gallery.slice().reverse())
  const background = ref<HTMLImageElement>()
  const beforeCrop = ref<Scene>()
  const armed = ref<Tool>()
  const selectOnly = ref(false)
  const hand = ref(false)
  const paint = ref<0 | 1>()
  const space = ref(false),
    panning = ref(false)
  const pressed = ref<Tool>()
  const currentTool = computed(() => tools.find((t) => t.type === (pressed.value || armed.value)))
  /**
   * Map modifier keys to a temporary drawing tool.
   * @param e - Originating user interface event.
   * @returns The tool type if a shortcut matches.
   */
  function shortcut(e: KeyboardEvent | PointerEvent): Tool | undefined {
    if (e.ctrlKey || e.metaKey) return e.shiftKey ? 'start' : 'zoom'
    if (e.altKey) return 'note'
    if (e.shiftKey) return 'arrow'
  }
  const input = ref<HTMLInputElement>()
  const editing = ref(false)
  // Measure in screen coordinates so the pivot stays fixed under zoom and pan,
  // including when the pointer leaves the canvas during a captured drag.
  const turning = ref<{ cx: number; cy: number; start: number; degrees: number }>()
  const loading = ref(false)
  return {
    hand,
    paint,
    pendingImage,
    pinned,
    sharedSelection,
    contour,
    menu,
    travelTarget,
    selectOnly,
    armed,
    selected,
    turning,
    gesture,
    tracing,
    linked,
    viewport,
    panning,
    pressed,
    space,
    selectedLevel,
    owners,
    index,
    editScenes,
    loading,
    menuOpen,
    point,
    canvasMarks,
    mark,
    project,
    scale,
    red,
    editing,
    input,
    wand,
    beforeCrop,
    reset,
    galleryOpen,
    $q,
    sourceItem,
    sourceMenu,
    layersOpen,
    selectedMotif,
    layers,
    composition,
    fileTarget,
    layerUpload,
    background,
    zoom,
    upload,
    penColor,
    stroke,
    beginPan,
    shortcut,
    tools,
    pan,
    wandTool,
    galleryTab,
    currentTool,
    transform,
    traceImage,
    activeLayer,
    pick,
    panel,
    icons,
    palette,
    montageTools,
    latest,
    motifSize,
    toggleContour,
    thumbnails,
  }
}
