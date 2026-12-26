import type Editor from '@/editor/Editor.vue'
import { type Board, type Concept } from '@/project/model'
export type Props = {
  board: Board
  editor?: InstanceType<typeof Editor>
  blocked: boolean
  warning: string
}
export type Events = { remoteChange: []; append: [concept: Concept]; discard: [] }
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
