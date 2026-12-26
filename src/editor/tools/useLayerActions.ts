import { tr } from '@/app/i18n'
import { computed } from 'vue'
import { panelRows, saveOrder, type Level } from '@/project/layers/layerOrder'
import { setMotifScale } from '@/project/layers/geometry'
import { type Cue, type Layer, type LayerMark } from '@/project/layers/effects'
import { type ImageLook } from '@/media/images/imageLook'
import type { useDrawingState } from '../useDrawingState'
import type { useTextEditing } from './useTextEditing'
import type { useToolSelection } from './useToolSelection'
import type { Bindings } from '../bindings'
import type { useDrawingHistory } from '../useDrawingHistory'
import type { useMaskTools } from './useMaskTools'
/**
 * Coordinate layer selection, styling and reordering.
 * @param dependencies - Active layers, text and mask tools and undo checkpoints.
 * @returns Layer controls and stacking information.
 */
export function useLayerActions(
  dependencies: ReturnType<typeof useDrawingState> &
    ReturnType<typeof useTextEditing> &
    ReturnType<typeof useToolSelection> &
    Bindings &
    ReturnType<typeof useDrawingHistory> &
    ReturnType<typeof useMaskTools>,
) {
  const {
    gesture,
    endText,
    choose,
    selected,
    draft,
    sharedSelection,
    pinned,
    selectOnly,
    remember,
    travelTarget,
    selectedLevel,
    selectedMotif,
    layers,
    composition,
    index,
    props,
    menu,
    startWand,
    fileTarget,
    layerUpload,
    mark,
  } = dependencies
  /**
   * Focus a local layer, a shared layer or the scene background.
   * @param l - Chosen panel row.
   * @returns Nothing.
   */
  function selectLayer(l: Level) {
    if (gesture.pointer !== undefined) return
    endText()
    choose()
    selected.value = l ? draft.value.marks.indexOf(l) : -1
    if (l && selected.value < 0) sharedSelection.value = l
    pinned.value = l ?? undefined
    selectOnly.value = true
  }
  /**
   * Merge image adjustments into the draft.
   * @param value - Changed appearance settings.
   * @returns Nothing.
   */
  function changeImage(value: ImageLook) {
    remember()
    draft.value.look = { ...draft.value.look, ...value }
  }
  /**
   * Merge editable settings while respecting layer locks.
   * @param layer - Target layer.
   * @param change - Changed properties.
   * @returns Nothing.
   */
  function patch(layer: LayerMark, change: Partial<Layer>) {
    if (layer.layer.locked && change.locked === undefined && change.hidden === undefined) return
    if (travelTarget.value === layer && (change.hidden || change.locked)) travelTarget.value = undefined
    remember()
    Object.assign(layer.layer, change)
  }
  /**
   * Update the selected appearance and motif scale together.
   * @param look - Visual adjustments.
   * @param scale - Absolute scale.
   * @returns Nothing.
   */
  function patchRibbon(look: ImageLook, scale?: number) {
    const m = selectedLevel.value
    if (!m || m.layer.locked) return
    // Resetting the look and the scale together should take just one undo.
    patch(m, look)
    if (scale !== undefined && m === selectedMotif.value) setMotifScale(m, scale)
  }
  const levels = computed(() => panelRows(draft.value, layers.value, composition.value.strips[index]))
  /**
   * Resolve the selected layer name.
   * @param m - Drawing mark.
   * @returns An explicit name, source title or localized type.
   */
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
  /**
   * Move an artwork level in the current scene stack.
   * @param layer - Level to move.
   * @param delta - Signed steps toward the front.
   * @returns Nothing.
   */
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
  /**
   * Dispatch a tool for an unlocked layer.
   * @param l - Selected layer.
   * @param action - Requested action.
   * @returns Nothing.
   */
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
  /**
   * Update the draft camera cue.
   * @param change - Changed timing fields.
   * @returns Nothing.
   */
  function patchCamera(change: Partial<Cue>) {
    remember()
    draft.value.cameraCue = { ...draft.value.cameraCue, ...change }
  }
  /**
   * Delete the selected unlocked mark.
   * @returns Nothing.
   */
  function remove() {
    travelTarget.value = undefined
    if (!mark.value || mark.value.layer?.locked) return
    remember()
    draft.value.marks.splice(selected.value, 1)
    selected.value = -1
  }
  return {
    patch,
    remove,
    layerLabel,
    patchCamera,
    patchRibbon,
    orderActions,
    order,
    levels,
    selectLayer,
    layerAction,
    changeImage,
  }
}
