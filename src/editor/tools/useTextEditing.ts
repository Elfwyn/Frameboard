import { uuid } from '@/project/identity'
import { computed, nextTick } from 'vue'
import { type Point, type Scene, clone } from '@/project/model'
import { clamp } from '@/project/timeline/motion'
import { isLayer } from '@/project/layers/effects'
import type { useDrawingState } from '../useDrawingState'
import type { useToolSelection } from './useToolSelection'
import type { Bindings } from '../bindings'
import type { useDrawingHistory } from '../useDrawingHistory'
/**
 * Manage context menus and inline annotation editing.
 * @param dependencies - Draft, tool selection and history for text changes.
 * @returns Menu and text handlers and input styling.
 */
export function useTextEditing(
  dependencies: ReturnType<typeof useDrawingState> &
    ReturnType<typeof useToolSelection> &
    Bindings &
    ReturnType<typeof useDrawingHistory>,
) {
  const {
    menuOpen,
    cancelDrag,
    pendingImage,
    travelTarget,
    point,
    pinned,
    hit,
    canvasMarks,
    draft,
    selected,
    sharedSelection,
    armed,
    mark,
    project,
    scale,
    choose,
    viewport,
    menu,
    red,
    editing,
    input,
    remember,
    wand,
    props,
    beforeCrop,
  } = dependencies
  let menuAt: Point = [0, 0]
  let menuScroll = 0
  /**
   * Dismiss the drawing menu and restore its scroll position.
   * @returns Nothing.
   */
  function closeMenu() {
    menuOpen.value = false
    if (window.scrollY !== menuScroll) window.scrollTo({ top: menuScroll, behavior: 'instant' })
  }
  /**
   * Inspect the clicked mark and open its drawing menu.
   * @param event - Originating user interface event.
   * @returns Nothing.
   */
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
  /**
   * Begin a text annotation from the ribbon.
   * @returns Nothing.
   */
  function ribbonText() {
    choose()
    const rect = viewport.value!.getBoundingClientRect()
    menuAt = point({ clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 })
    editText(true)
  }
  /**
   * Position and focus the annotation field.
   * @param insert - Whether to create a new mark.
   * @returns Nothing.
   */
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
  /**
   * Finish the text edit or restore the original mark.
   * @param cancel - Whether to restore the previous state.
   * @returns Nothing.
   */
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
  /**
   * Select and edit a double-clicked text mark.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function doubleClick(e: MouseEvent) {
    if (wand.value || props.previewing || beforeCrop.value) return
    selected.value = hit(document.elementFromPoint(e.clientX, e.clientY))
    if (selected.value >= draft.value.marks.length) selected.value = -1
    if (mark.value?.type === 'text') editText(false)
  }
  return { endText, doubleClick, textStyle, editText, ribbonText, context, closeMenu }
}
