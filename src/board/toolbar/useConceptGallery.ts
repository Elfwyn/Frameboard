import { tr, errorText } from '@/app/i18n'
import { nextTick } from 'vue'
import { type Scene, number, empty, type Concept } from '@/project/model'
import { replaceBackground } from '@/project/artwork'
import { addImage } from '@/project/storage/images'
import { dataUrl } from '@/project/storage/files'
import { renderFrame } from '@/export/renderFrame'
import { removeCard } from '@/project/boardActions'
import type { useBoardState } from '../useBoardState'
/**
 * Connect gallery operations to scene history.
 * @param dependencies - Board selection, gallery visibility and undo history.
 * @returns Card and placement commands.
 */
export function useConceptGallery(dependencies: ReturnType<typeof useBoardState>) {
  const { transport, galleryOpen, checkpoint, board, importing, composition, $q, scenes } = dependencies
  /**
   * Switch between the scene sheet and concept gallery.
   * @returns Nothing.
   */
  function toggleGallery() {
    transport.pause()
    galleryOpen.value = !galleryOpen.value
    window.scrollTo(0, 0)
  }
  /**
   * Add imported gallery cards as one edit.
   * @param items - New gallery entries.
   * @returns Nothing.
   */
  function appendConcepts(items: Concept[]) {
    if (!items.length) return
    checkpoint()
    board.value.gallery = [...(board.value.gallery || []), ...items]
  }
  /**
   * Save a rendered scene as a gallery concept.
   * @param s - Scene being edited.
   * @param i - Zero-based scene index.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Decode and store selected artwork in the gallery.
   * @param files - Selected files.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Update a gallery title with undo support.
   * @param item - Gallery entry.
   * @param title - Display title.
   * @returns Nothing.
   */
  function renameConcept(item: Concept, title: string) {
    checkpoint('concept-' + item.id)
    item.title = title
  }
  /**
   * Delete a gallery entry while preserving source references.
   * @param item - Gallery entry.
   * @returns Nothing.
   */
  function removeConcept(item: Concept) {
    checkpoint()
    removeCard(board.value, item)
  }
  /**
   * Apply the chosen image to a scene or insert a new row.
   * @param item - Gallery entry.
   * @param scene - Target scene.
   * @returns Nothing.
   */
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
  return {
    toggleGallery,
    appendConcepts,
    placeConcept,
    removeConcept,
    collectScene,
    importConcepts,
    renameConcept,
  }
}
