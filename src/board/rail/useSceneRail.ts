import type { Bindings } from './bindings'
import { useRailWindow } from './useRailWindow'
import { useRailInput } from './useRailInput'
/**
 * Combine scene window tracking and input handlers.
 * @param bindings - Component props, models and event callbacks.
 * @returns Rail state and commands.
 */
export function useSceneRail(bindings: Bindings) {
  const railWindow = useRailWindow(bindings)
  const railInput = useRailInput(railWindow)
  return { ...bindings, ...railWindow, ...railInput }
}
