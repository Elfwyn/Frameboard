import type { Bindings } from './bindings'
import { useDrawingState } from './useDrawingState'
import { useToolSelection } from './tools/useToolSelection'
import { useDrawingHistory } from './useDrawingHistory'
import { useTextEditing } from './tools/useTextEditing'
import { useMaskTools } from './tools/useMaskTools'
import { useLayerActions } from './tools/useLayerActions'
import { useImageEditing } from './tools/useImageEditing'
import { useWindowOverlays } from './canvas/useWindowOverlays'
import { usePointerStart } from './canvas/usePointerStart'
import { usePointerMove } from './canvas/usePointerMove'
import { usePointerFinish } from './canvas/usePointerFinish'
import { useDrawingSession } from './useDrawingSession'
import { useDrawingKeys } from './useDrawingKeys'
/**
 * Connect drawing state, tools and session lifecycle.
 * @param bindings - Component props, models and event callbacks.
 * @returns The shared editor context.
 */
export function useEditor(bindings: Bindings) {
  const canvas = { ...bindings, ...useDrawingState(bindings) }
  const tools = { ...canvas, ...useToolSelection(canvas) }
  const history = { ...tools, ...useDrawingHistory(tools) }
  const text = { ...history, ...useTextEditing(history) }
  const masks = { ...text, ...useMaskTools(text) }
  const layers = { ...masks, ...useLayerActions(masks) }
  const images = { ...layers, ...useImageEditing(layers) }
  const session = { ...images, ...useDrawingSession(images) }
  useDrawingKeys(session)

  const overlays = useWindowOverlays(canvas)
  return {
    ...session,
    ...overlays,
    ...usePointerStart({ ...tools, ...overlays }),
    ...usePointerMove(tools),
    ...usePointerFinish(history),
  }
}
export const EditorContext: import('vue').InjectionKey<ReturnType<typeof useEditor>> = Symbol('Editor')
