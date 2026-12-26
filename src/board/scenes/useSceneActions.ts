import { useRowDrag } from './useRowDrag'
import { useBoardPreview } from './useBoardPreview'
import { useSceneTiming } from './useSceneTiming'
import { tr } from '@/app/i18n'
import { ref, nextTick } from 'vue'
import { type Scene, type Board, empty, clone } from '@/project/model'
import { defaults } from '@/project/columns'
import { duplicateScene, removeScene } from '@/project/boardActions'
import type { useBoardState } from '../useBoardState'
/**
 * Connect scene edits and selection to workspace history.
 * @param dependencies - Board selection, timeline, dialogs and history checkpoints.
 * @returns Row editing and preview commands.
 */
export function useSceneActions(dependencies: ReturnType<typeof useBoardState>) {
  const {
    transport,
    chosenId,
    editor,
    contextSlot,
    menus,
    adjusting,
    checkpoint,
    board,
    $q,
    scenes,
    stripsEnabled,
    composition,
    toggleStrips,
    galleryOpen,
  } = dependencies
  /**
   * Pause playback and open a private copy of the scene.
   * @param scene - Target scene.
   * @returns Nothing.
   */
  function openEditor(scene: Scene) {
    transport.pause()
    chosenId.value = scene.id
    editor.value = clone(scene)
    for (const m of editor.value.marks) m.id ??= crypto.randomUUID()
    nextTick(() => {
      const row = document.getElementById('row-' + scene.id)
      row?.scrollIntoView({ block: 'start', inline: 'start', behavior: 'instant' })
    })
  }
  /**
   * Open the row menu at the event position.
   * @param id - Stable scene identifier.
   * @param event - Originating user interface event.
   * @returns Nothing.
   */
  function sceneMenu(id: string, event: Event) {
    contextSlot.value = undefined
    menus.get(id)?.show(event)
  }
  /**
   * Pause playback and open the image dialog.
   * @param index - Scene index.
   * @returns Nothing.
   */
  function adjustImage(index: number) {
    transport.pause()
    adjusting.value = index
  }
  /**
   * Commit the image dialog result and close it.
   * @param scene - Target scene.
   * @returns Nothing.
   */
  function applyImage(scene: Scene) {
    updateScene(scene)
    adjusting.value = undefined
  }
  /**
   * Replace the board after an undo checkpoint.
   * @param updated - Board with revised timing.
   * @returns Nothing.
   */
  function rhythmUpdate(updated: Board) {
    checkpoint()
    board.value = updated
  }
  /**
   * Select a scene and scroll it into view.
   * @param id - Stable scene identifier.
   * @returns Nothing.
   */
  function chooseRow(id: string) {
    chosenId.value = id
    document.getElementById('row-' + id)?.scrollIntoView({ block: 'center', inline: 'nearest' })
  }
  const { previewDraft, closePreview, preview } = useBoardPreview(dependencies)
  const annotated = ref(true)
  const file = ref<HTMLInputElement>(),
    title = ref<HTMLInputElement>()
  const { drag, over, beginDrag, move } = useRowDrag(dependencies)
  const shots = [
    'Weit',
    'Totale',
    'Halbtotale',
    'Amerikanisch',
    'Halbnah',
    'Nahaufnahme',
    'Großaufnahme',
    'Detail',
  ]
  const { edit, duration, changeStart } = useSceneTiming(dependencies)
  /**
   * Insert a blank or duplicated scene.
   * @param i - Zero-based scene index.
   * @param source - Optional scene to copy.
   * @returns Nothing.
   */
  function add(i: number, source?: Scene) {
    checkpoint()
    const s = source ? duplicateScene(source) : empty()
    chosenId.value = s.id
    scenes.value.splice(i, 0, s)
    nextTick(() => {
      const row = document.getElementById('row-' + s.id)
      row?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      row?.querySelector<HTMLTextAreaElement>('.scene-title')?.focus({ preventScroll: true })
    })
  }
  /**
   * Store an edited project title.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function renameBoard(e: Event) {
    checkpoint('title')
    board.value.title = (e.target as HTMLInputElement).value
  }
  /**
   * Request explicit confirmation for a board change.
   * @param title - Display title.
   * @param message - Dialog message.
   * @param label - Confirmation label.
   * @param action - Callback on acceptance.
   * @returns Nothing.
   */
  function confirm(title: string, message: string, label: string, action: () => void) {
    $q.dialog({
      title,
      message,
      cancel: { label: tr('cancel'), flat: true, noCaps: true },
      ok: { label, noCaps: true, unelevated: true },
    }).onOk(action)
  }
  /**
   * Ask before removing a scene and its references.
   * @param s - Scene being edited.
   * @returns Nothing.
   */
  function remove(s: Scene) {
    const uses = scenes.value.filter((row) => row.marks.some((m) => m.layer?.source === s.id))
    confirm(
      tr('confirmDelete'),
      (s.title || tr('untitled')) +
        (uses.length ? ' · ' + tr('referencedLayer', { count: String(uses.length) }) : ''),
      tr('delete'),
      () => {
        const i = scenes.value.findIndex((t) => t.id === s.id)
        if (i >= 0) {
          checkpoint()
          removeScene(scenes.value, s.id)
        }
      },
    )
  }
  /**
   * Replace the edited scene and its linked owners in one checkpoint.
   * @param s - Scene being edited.
   * @param linked - Other edited scenes.
   * @returns Nothing.
   */
  function updateScene(s: Scene, linked: Scene[] = []) {
    const reveal = !stripsEnabled.value && !composition.value.spanning
    checkpoint()
    for (const row of [s, ...linked]) {
      const index = scenes.value.findIndex((t) => t.id === row.id)
      if (index >= 0) scenes.value[index] = row
    }
    if (reveal && composition.value.spanning) toggleStrips()
    editor.value = undefined
  }
  /**
   * Ask before replacing the workspace with a blank board.
   * @returns Nothing.
   */
  function newBoard() {
    confirm(tr('confirmNew'), tr('replaceBoard'), tr('create'), () => {
      checkpoint()
      galleryOpen.value = false
      board.value = { title: '', offset: 0, columns: [...defaults], scenes: [empty()] }
      nextTick(() => title.value?.focus())
    })
  }
  return {
    openEditor,
    updateScene,
    annotated,
    file,
    confirm,
    add,
    newBoard,
    chooseRow,
    closePreview,
    drag,
    applyImage,
    rhythmUpdate,
    preview,
    edit,
    move,
    remove,
    adjustImage,
    renameBoard,
    title,
    previewDraft,
    over,
    beginDrag,
    sceneMenu,
    changeStart,
    shots,
    duration,
  }
}
