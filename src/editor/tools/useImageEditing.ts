import { tr, errorText } from '@/app/i18n'
import { clone } from '@/project/model'
import { dataUrl } from '@/project/storage/files'
import { addImage, prepareFilter } from '@/project/storage/images'
import { replaceBackground } from '@/project/artwork'
import { sizeMotif } from '@/project/layers/geometry'
import { type LayerMark } from '@/project/layers/effects'
import { type ImageFilter } from '@/media/images/filters'
import { fillFrame, zoomCrop } from '@/media/images/crop'
import type { useDrawingState } from '../useDrawingState'
import type { useToolSelection } from './useToolSelection'
import type { Bindings } from '../bindings'
import type { useDrawingHistory } from '../useDrawingHistory'
import type { useLayerActions } from './useLayerActions'
/**
 * Bind framing, filters and mark appearance to drawing history.
 * @param dependencies - Drawing selection, image tools, layer actions and history.
 * @returns Image and annotation commands.
 */
export function useImageEditing(
  dependencies: ReturnType<typeof useDrawingState> &
    ReturnType<typeof useToolSelection> &
    Bindings &
    ReturnType<typeof useDrawingHistory> &
    ReturnType<typeof useLayerActions>,
) {
  const {
    background,
    loading,
    choose,
    reset,
    beforeCrop,
    draft,
    remember,
    gesture,
    cancelDrag,
    $q,
    viewport,
    editing,
    menuOpen,
    selectedMotif,
    zoom,
    wand,
    props,
    patch,
    layerUpload,
    upload,
    mark,
    penColor,
    stroke,
  } = dependencies
  /**
   * Fit, fill or interactively crop the background.
   * @param mode - Selected mode.
   * @returns Nothing.
   */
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
  /**
   * Commit or revert the interactive crop.
   * @param cancel - Whether to restore the previous state.
   * @returns Nothing.
   */
  function endCrop(cancel = false) {
    if (!beforeCrop.value) return
    if (gesture.pointer !== undefined) cancelDrag()
    if (cancel) draft.value = beforeCrop.value
    else if (JSON.stringify(beforeCrop.value.crop) !== JSON.stringify(draft.value.crop))
      remember(beforeCrop.value)
    beforeCrop.value = undefined
  }
  /**
   * Prepare and apply the chosen background filter.
   * @param filter - Image effect to apply.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Zoom around the center of the viewport.
   * @param deltaY - Signed wheel distance.
   * @returns Nothing.
   */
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
  /**
   * Zoom the crop, selected motif or viewport as appropriate.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function wheel(e: WheelEvent) {
    if (gesture.pointer !== undefined || editing.value || menuOpen.value) return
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
  /**
   * Import a local image for the background or a layer.
   * @param file - Selected file.
   * @param layer - Optional destination layer.
   * @returns A promise that resolves on completion.
   */
  async function load(file?: File, layer?: LayerMark) {
    if (!file || wand.value || beforeCrop.value || loading.value || gesture.pointer !== undefined) return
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
  /**
   * Clear the current background and its settings.
   * @returns Nothing.
   */
  function removeImage() {
    remember()
    replaceBackground(draft.value, '')
  }
  /**
   * Change the active pen or selected mark color.
   * @param c - CSS color.
   * @returns Nothing.
   */
  function recolor(c: string) {
    if (mark.value) {
      remember()
      mark.value.color = c
    } else penColor.value = c
  }
  /**
   * Change the pen or selected stroke width.
   * @param v - Requested width in pixels.
   * @returns Nothing.
   */
  function resize(v: number | null) {
    if (!v) return
    if (mark.value) {
      remember()
      mark.value.width = v
    } else stroke.value = v
  }
  return {
    endCrop,
    load,
    wheel,
    recolor,
    resize,
    setFraming,
    setFilter,
    removeImage,
    magnify,
  }
}
