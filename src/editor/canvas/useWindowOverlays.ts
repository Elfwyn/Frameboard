import { computed } from 'vue'
import { shapeBox } from '@/project/layers/geometry'
import { number } from '@/project/model'
import { svgLook } from '@/media/images/imageLook'
import type { useDrawingState } from '../useDrawingState'
import type { Bindings } from '../bindings'
/**
 * Project inherited picture windows with their source transforms.
 * @param dependencies - Editor bindings and canvas element references.
 * @returns Visible shared window geometry.
 */
export function useWindowOverlays(dependencies: ReturnType<typeof useDrawingState> & Bindings) {
  const { layersOpen, armed, mark, sharedSelection, tracing, composition, index, draft, editScenes } =
    dependencies
  // Shared windows live on a private copy of their first shot. Dragging one
  // must preserve the owner's timing and participate in the editor history.
  const windows = computed(() => {
    if (
      !layersOpen.value ||
      armed.value ||
      mark.value ||
      sharedSelection.value?.type === 'mask' ||
      tracing.value
    )
      return []
    return composition.value.strips[index].flatMap(({ mark: m, owner, last }) => {
      if (
        !m ||
        owner === index ||
        m.type !== 'pip' ||
        m.layer.hidden ||
        m.layer.locked ||
        (m.layer.behind && m.layer.source === draft.value.id)
      )
        return []
      const { x, y, w, h } = shapeBox(m)
      const source = m.layer.behind ? draft.value : editScenes.value.find((s) => s.id === m.layer.source)
      const transform =
        (m.layer.behind ? '' : svgLook(m.layer, x + w / 2, y + h / 2) || '') +
        (svgLook(source?.look, x + w / 2, y + h / 2) || '')
      return [{ m, x, y, w, h, transform, range: number(owner) + '–' + number(last) }]
    })
  })
  return { windows }
}
