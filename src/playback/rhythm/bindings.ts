import { type Board } from '@/project/model'
export type Props = {
  board: Board
  canUndo: boolean
  canRedo: boolean
  saving: boolean
  failed: boolean
}
export type Events = { close: []; undo: [redo: boolean]; update: [board: Board] }
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
