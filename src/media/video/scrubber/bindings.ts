import { type Concept } from '@/project/model'
import { type Clip } from '../library'
export type Props = { clip: Clip; items: Concept[]; target?: number; canBrowse: boolean }
export type Events = { grab: [item: Concept]; close: []; browse: [] }
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
