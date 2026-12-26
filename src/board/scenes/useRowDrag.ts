import { ribbonVisible } from '@/ui/ribbon/visibility'
import { ref } from 'vue'
import type { useBoardState } from '../useBoardState'
/**
 * Coordinate drag and drop reordering on the sheet.
 * @param dependencies - Board rows, selection and history.
 * @returns Drag indices and reorder commands.
 */
export function useRowDrag(dependencies: ReturnType<typeof useBoardState>) {
  const { chosenId, checkpoint, scenes } = dependencies
  const drag = ref(-1),
    over = ref(-1)
  /**
   * Record the source row of a scene drag.
   * @param i - Zero-based scene index.
   * @param id - Stable scene identifier.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function beginDrag(i: number, id: string, e: DragEvent) {
    drag.value = i
    e.dataTransfer?.setData('text/plain', id)
  }
  /**
   * Move a scene to a new row as one edit.
   * @param i - Zero-based scene index.
   * @param to - Destination index.
   * @returns Nothing.
   */
  function move(i: number, to: number) {
    drag.value = over.value = -1
    if (i < 0 || i === to || to < 0 || to >= scenes.value.length) return
    checkpoint()
    scenes.value.splice(to, 0, scenes.value.splice(i, 1)[0])
    if (ribbonVisible.value) chosenId.value = scenes.value[to].id
  }
  return { drag, over, beginDrag, move }
}
