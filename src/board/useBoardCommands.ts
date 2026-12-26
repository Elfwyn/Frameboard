import { toggleRibbon } from '@/ui/ribbon/visibility'
import { onMounted, onUnmounted } from 'vue'
import { helpTopic } from '@/handbook/help'
import type { useBoardState } from './useBoardState'
import type { useBoardMusic } from './toolbar/useBoardMusic'
import type { useSceneActions } from './scenes/useSceneActions'
import type { useProjectFiles } from './useProjectFiles'
/**
 * Connect project commands to keyboard and focus events.
 * @param dependencies - Workspace focus, open dialogs, transport and project actions.
 * @returns The command and focus handlers.
 */
export function useBoardCommands(
  dependencies: ReturnType<typeof useBoardState> &
    ReturnType<typeof useBoardMusic> &
    ReturnType<typeof useSceneActions> &
    ReturnType<typeof useProjectFiles>,
) {
  const {
    share,
    audioInput,
    galleryOpen,
    add,
    scenes,
    undo,
    file,
    newBoard,
    exportBoard,
    play,
    videoOpen,
    adjusting,
    asset,
    rhythmOpen,
    board,
    editor,
    focused,
    transport,
    busy,
    historyEnd,
  } = dependencies
  /**
   * Dispatch a selected board command.
   * @param command - Command name.
   * @returns Nothing.
   */
  function option(command: string) {
    switch (command) {
      case 'settings':
        share.value?.settings()
        break
      case 'handbook':
        helpTopic.value = 'contents'
        break
      case 'audio':
        audioInput.value?.click()
        break
      case 'add':
        galleryOpen.value = false
        add(scenes.value.length)
        break
      case 'undo':
        undo()
        break
      case 'redo':
        undo(true)
        break
      case 'open':
        file.value?.click()
        break
      case 'new':
        newBoard()
        break
      default:
        void exportBoard(command)
    }
  }
  /**
   * Handle board shortcuts outside modal tools and text inputs.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key === 'F1' &&
      play.value === undefined &&
      !videoOpen.value &&
      !document.querySelector('.q-dialog')
    ) {
      e.preventDefault()
      if (!e.repeat) toggleRibbon()
      return
    }
    if (adjusting.value !== undefined || asset.value || rhythmOpen.value || e.isComposing) return
    if (
      !galleryOpen.value &&
      e.code === 'Space' &&
      board.value.track &&
      !editor.value &&
      play.value === undefined &&
      !focused.value &&
      !(e.target as HTMLElement)?.closest('.q-menu,.q-dialog')
    ) {
      e.preventDefault()
      if (!e.repeat) transport.toggle()
      return
    }
    if (busy.value || !(e.ctrlKey || e.metaKey)) return
    if (e.key.toLowerCase() === 'z' || e.key === 'y') {
      e.preventDefault()
      undo(e.shiftKey || e.key === 'y')
    }
  }
  /**
   * Track text entry and close history groups on blur.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function focus(e: FocusEvent) {
    focused.value = e.type === 'focusin' && (e.target as HTMLElement).matches('input,textarea,select')
    if (!focused.value) historyEnd()
  }
  onMounted(() => window.addEventListener('keydown', key))
  onUnmounted(() => window.removeEventListener('keydown', key))
  return { option, focus }
}
