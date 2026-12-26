import { uuid } from '@/project/identity'
import { type Mark, clone } from '@/project/model'
import { isLayer } from '@/project/layers/effects'
import type { useDrawingState } from '../useDrawingState'
import type { Bindings } from '../bindings'
import type { useToolSelection } from '../tools/useToolSelection'
import type { useWindowOverlays } from './useWindowOverlays'
/**
 * Set up hit testing for new canvas gestures.
 * @param dependencies - Viewport, selection, tools and overlay window bounds.
 * @returns The pointer press handler.
 */
export function usePointerStart(
  dependencies: ReturnType<typeof useDrawingState> &
    Bindings &
    ReturnType<typeof useToolSelection> &
    ReturnType<typeof useWindowOverlays>,
) {
  const {
    gesture,
    loading,
    input,
    viewport,
    beforeCrop,
    draft,
    panning,
    space,
    hand,
    scale,
    beginPan,
    point,
    travelTarget,
    selected,
    hit,
    canvasMarks,
    windows,
    pinned,
    sharedSelection,
    armed,
    turning,
    direction,
    shortcut,
    linked,
    pendingImage,
    selectOnly,
    penColor,
    tools,
    stroke,
    props,
    tracing,
    mark,
  } = dependencies
  /**
   * Capture the pointer and initialize the requested edit or pan.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function start(e: PointerEvent) {
    if ((e.button !== 0 && e.button !== 1) || gesture.pointer !== undefined || loading.value) return
    input.value?.blur()
    viewport.value?.focus({ preventScroll: true })
    gesture.pointer = e.pointerId
    viewport.value!.setPointerCapture(e.pointerId)
    if (beforeCrop.value && draft.value.crop) {
      gesture.cropDrag = { x: e.clientX, y: e.clientY, start: draft.value.crop }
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
      gesture.drag = {
        at,
        original: clone(m),
        handle: 'travel',
        creating: false,
        previous: clone(draft.value),
      }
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
      gesture.drag = {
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
    gesture.drag = {
      at,
      original: clone(mark.value),
      handle: type ? '' : handle,
      creating: !!type,
      previous,
    }
  }
  return { start }
}
