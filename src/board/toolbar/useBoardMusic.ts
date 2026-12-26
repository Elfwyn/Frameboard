import { tr, errorText } from '@/app/i18n'
import { computed, ref, nextTick } from 'vue'
import { audioExtension } from '@/media/audio/audioFormats'
import { columns, defaults, type Column } from '@/project/columns'
import type { useBoardState } from '../useBoardState'
import type { useConceptGallery } from './useConceptGallery'
/**
 * Coordinate soundtrack imports and column visibility.
 * @param dependencies - Board history, soundtrack transport and gallery visibility controls.
 * @returns Music commands and sheet layout state.
 */
export function useBoardMusic(
  dependencies: ReturnType<typeof useBoardState> & ReturnType<typeof useConceptGallery>,
) {
  const { galleryOpen, toggleGallery, rhythmOpen, board, checkpoint, transport, $q, editor, play } =
    dependencies
  const audioInput = ref<HTMLInputElement>()
  /**
   * Open rhythm editing or reveal the soundtrack columns.
   * @param rhythm - Whether to open the rhythm view.
   * @returns Nothing.
   */
  function showMusic(rhythm: boolean) {
    if (galleryOpen.value) toggleGallery()
    if (rhythm) rhythmOpen.value = true
    else revealTrack()
  }
  /**
   * Show soundtrack and lyrics and scroll to the first columns.
   * @returns Nothing.
   */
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
  /**
   * Import a chosen audio file and checkpoint the board.
   * @param file - Selected file.
   * @returns A promise that resolves on completion.
   */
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
  /**
   * Load the first supported dropped audio file.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function dropTrack(e: DragEvent) {
    if (galleryOpen.value || editor.value || play.value !== undefined || !e.dataTransfer?.files.length)
      return
    const file = Array.from(e.dataTransfer.files).find((f) => audioExtension(f.name))
    if (file) void loadTrack(file)
  }
  /**
   * Detach the soundtrack after stopping playback.
   * @returns Nothing.
   */
  function removeTrack() {
    transport.pause()
    checkpoint()
    delete board.value.track
  }
  const currentColumn = ref<Column>()
  /**
   * Resolve the active sheet column from its element.
   * @param event - Originating user interface event.
   * @returns Nothing.
   */
  function identifyColumn(event: Event) {
    const key = (event.target as Element).closest<HTMLElement>('[data-column]')?.dataset.column
    currentColumn.value = columns.find((id) => id === key)
  }
  const shown = computed<Column[]>({
    /**
     * Read saved or default columns.
     * @returns The visible column keys.
     */
    get: () => board.value.columns ?? defaults,
    /**
     * Save the column selection as an undoable change.
     * @param value - Visible column keys.
     * @returns Nothing.
     */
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
  return {
    audioInput,
    showMusic,
    dropTrack,
    loadTrack,
    shown,
    removeTrack,
    revealTrack,
    active,
    layout,
    identifyColumn,
    currentColumn,
  }
}
