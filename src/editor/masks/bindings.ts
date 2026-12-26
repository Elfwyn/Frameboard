import { type Point } from '@/project/model'
import { type LayerMark } from '@/project/layers/effects'
import { type Crop } from '@/media/images/crop'
export type Props = {
  src: string
  existing?: LayerMark
  crop?: Crop
  space: boolean
  paint?: 0 | 1
}
export type Events = { apply: [rings: Point[][]]; cancel: []; error: [] }
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
