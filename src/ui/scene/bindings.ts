import { type Mark } from '@/project/model'
export type Props = {
  marks: Mark[]
  selected?: number
  pinned?: boolean
  contour?: boolean
  selecting?: boolean
}
export type Bindings = {
  props: Readonly<Props>
}
