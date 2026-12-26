import { type Strip } from '@/project/timeline/spans'
import { type LayerMark } from '@/project/layers/effects'
import { tr } from '@/app/i18n'
import { computed } from 'vue'
import { number } from '@/project/model'
import type { useBoardState } from '../useBoardState'
import type { useSceneActions } from './useSceneActions'
/**
 * Bind spanning artwork to its owner scene.
 * @param dependencies - Projected strips, scene selection and editing commands.
 * @returns Strip appearance, selection and editing actions.
 */
export function useImageStrips(
  dependencies: ReturnType<typeof useBoardState> & ReturnType<typeof useSceneActions>,
) {
  const {
    stripsEnabled,
    composition,
    contextSlot,
    board,
    scenes,
    transport,
    openEditor,
    asset,
    updateScene,
  } = dependencies
  const showStrips = computed(() => stripsEnabled.value && composition.value.spanning)
  /**
   * Remember the selected layer slot for the context menu.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function stripContext(e: Event) {
    const slot = (e.target as HTMLElement)?.closest<HTMLElement>('.asset-bar')?.dataset.slot
    contextSlot.value = slot === undefined ? undefined : Number(slot)
  }
  const imageTitles = computed(() => new Map(board.value.gallery?.map((g) => [g.image, g.title])))
  /**
   * Identify a strip and its row range.
   * @param bar - Image strip.
   * @returns The localized tooltip.
   */
  function stripLabel(bar: Strip) {
    const name =
      bar.mark?.layer.name || imageTitles.value.get(bar.image) || scenes.value[bar.owner].title
    return [
      bar.mark ? tr('editSpan') : tr('newInset'),
      name,
      number(bar.owner) + (bar.last !== bar.owner ? '–' + number(bar.last) : ''),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  /**
   * Hash an asset name to a repeatable hue.
   * @param image - Image asset name.
   * @returns The strip color in CSS.
   */
  function stripColor(image: string) {
    let hash = 0
    for (const c of image) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0
    return 'hsl(' + Math.abs(hash % 360) + ' 56% 40%)'
  }
  /**
   * Open the appropriate editor for a strip.
   * @param strip - Image span.
   * @param row - Zero-based row index.
   * @returns Nothing.
   */
  function selectStrip(strip: Strip, row: number) {
    transport.pause()
    if (strip.mark?.type === 'mask' || strip.mark?.layer.locked) openEditor(scenes.value[strip.owner])
    else asset.value = { strip, row }
  }
  /**
   * Rebuild the owner marks after a span edit.
   * @param value - Replacement layer or undefined to remove it.
   * @returns The revised owner scene.
   */
  function replaceSpan(value?: LayerMark) {
    const { owner, mark } = asset.value!.strip
    const scene = scenes.value[owner]
    const marks = scene.marks.slice()
    if (mark) marks.splice(marks.indexOf(mark), 1, ...(value ? [value] : []))
    else if (value) marks.push(value)
    asset.value = undefined
    return { ...scene, marks }
  }
  /**
   * Commit a span edit to the owner scene.
   * @param value - Replacement layer or undefined to remove it.
   * @returns Nothing.
   */
  function saveSpan(value?: LayerMark) {
    updateScene(replaceSpan(value))
  }
  /**
   * Transfer the span edit to the full drawing editor.
   * @param value - Replacement layer or undefined to remove it.
   * @returns Nothing.
   */
  function editOwner(value?: LayerMark) {
    openEditor(replaceSpan(value))
  }
  return { editOwner, saveSpan, showStrips, selectStrip, stripContext, stripLabel, stripColor }
}
