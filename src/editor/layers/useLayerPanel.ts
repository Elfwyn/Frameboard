import type { Bindings } from './bindings'
import { useLayerList } from './useLayerList'
import { useLayerSorting } from './useLayerSorting'
/**
 * Combine layer presentation and reordering.
 * @param bindings - Component props, models and event callbacks.
 * @returns The layer panel controls.
 */
export function useLayerPanel(bindings: Bindings) {
  const layerList = useLayerList(bindings)
  const layerSorting = useLayerSorting({ ...layerList, ...bindings })
  return { ...bindings, ...layerList, ...layerSorting }
}
