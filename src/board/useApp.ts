import { useBoardState } from './useBoardState'
import { useSceneActions } from './scenes/useSceneActions'
import { useImageStrips } from './scenes/useImageStrips'
import { useConceptGallery } from './toolbar/useConceptGallery'
import { useBoardMusic } from './toolbar/useBoardMusic'
import { useProjectFiles } from './useProjectFiles'
import { useBoardCommands } from './useBoardCommands'
import { useApiControls } from './useApiControls'
/**
 * Assemble board state, commands and desktop integration.
 * @returns The shared component context.
 */
export function useApp() {
  const board = useBoardState()
  const scenes = { ...board, ...useSceneActions(board) }
  const imageStrips = useImageStrips(scenes)
  const gallery = useConceptGallery(board)
  const music = useBoardMusic({ ...board, ...gallery })
  const files = useProjectFiles(scenes)
  const workspace = { ...scenes, ...imageStrips, ...gallery, ...music, ...files }
  const commands = { ...workspace, ...useBoardCommands(workspace) }
  return { ...commands, ...useApiControls(commands) }
}
export const AppContext: import('vue').InjectionKey<ReturnType<typeof useApp>> = Symbol('App')
