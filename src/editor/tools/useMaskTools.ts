import { uuid } from '@/project/identity'
import { tr } from '@/app/i18n'
import { type Point, type Concept } from '@/project/model'
import { images, sceneImage } from '@/project/storage/images'
import { replaceBackground } from '@/project/artwork'
import { type LayerMark } from '@/project/layers/effects'
import type { useDrawingState } from '../useDrawingState'
import type { Bindings } from '../bindings'
import type { useTextEditing } from './useTextEditing'
import type { useToolSelection } from './useToolSelection'
import type { useDrawingHistory } from '../useDrawingHistory'
/**
 * Connect the selection wand to gallery and layer tools.
 * @param dependencies - Draft, current selection, text editor and undo history.
 * @returns Source and mask commands.
 */
export function useMaskTools(
  dependencies: ReturnType<typeof useDrawingState> &
    Bindings &
    ReturnType<typeof useTextEditing> &
    ReturnType<typeof useToolSelection> &
    ReturnType<typeof useDrawingHistory>,
) {
  const {
    loading,
    gesture,
    props,
    draft,
    endText,
    choose,
    reset,
    galleryOpen,
    wand,
    paint,
    remember,
    selected,
    $q,
    sourceItem,
    sourceMenu,
    pendingImage,
    layersOpen,
    menuOpen,
  } = dependencies
  /**
   * Prepare a source for pixel selection.
   * @param image - Image asset name.
   * @param existing - Optional mask being revised.
   * @returns Nothing.
   */
  function startWand(image?: string, existing?: LayerMark) {
    if (loading.value || gesture.pointer !== undefined || existing?.layer.locked) return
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
  /**
   * Close pixel selection and apply any returned contours.
   * @param rings - New outlines or undefined on cancellation.
   * @returns Nothing.
   */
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
  /**
   * Close a failed selection and report the error.
   * @returns Nothing.
   */
  function wandError() {
    endWand()
    $q.notify({ type: 'negative', message: tr('badImage') })
  }
  /**
   * Open actions for the requested gallery source.
   * @param item - Gallery entry.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function sourceOptions(item: Concept, e: MouseEvent) {
    sourceItem.value = item
    sourceMenu.value?.show(e)
  }
  /**
   * Begin automatic or manual extraction from gallery artwork.
   * @param image - Image asset name.
   * @param type - Mark type.
   * @returns Nothing.
   */
  function extract(image: string, type: 'wand' | 'mask') {
    if (type === 'wand') startWand(image)
    else insertSource('mask', image)
  }
  /**
   * Arm a drawing tool with the chosen source.
   * @param type - Mark type.
   * @param image - Image asset name.
   * @returns Nothing.
   */
  function insertSource(type: 'mask' | 'pip' | 'split', image = sourceItem.value?.image) {
    if (!image || gesture.pointer !== undefined || loading.value) return
    endText()
    choose(type)
    pendingImage.value = image
    galleryOpen.value = false
    if (type === 'mask') reset()
  }
  /**
   * Show or hide the layer panel.
   * @returns Nothing.
   */
  function toggleLayers() {
    galleryOpen.value = false
    layersOpen.value = !layersOpen.value
  }
  /**
   * Open the editor gallery when no pointer is captured.
   * @returns Nothing.
   */
  function openGallery() {
    if (gesture.pointer === undefined && !menuOpen.value && !props.previewing) galleryOpen.value = true
  }
  /**
   * Apply the gallery selection as background artwork.
   * @param image - Image asset name.
   * @returns Nothing.
   */
  function pickImage(image: string) {
    if (loading.value || gesture.pointer !== undefined) return
    endText()
    if (pendingImage.value) choose()
    galleryOpen.value = false
    if (draft.value.image === image) return
    remember()
    replaceBackground(draft.value, image)
  }
  return {
    startWand,
    endWand,
    wandError,
    toggleLayers,
    extract,
    insertSource,
    pickImage,
    openGallery,
    sourceOptions,
  }
}
