import { type LayerType, type LayerMark, type Layer } from '@/project/layers/effects'
import { type Level } from '@/project/layers/layerOrder'
import { type Strip } from '@/project/timeline/spans'
import { type Scene, type Concept } from '@/project/model'
import { type ImageLook } from '@/media/images/imageLook'
export type Props = {
  layers: LayerMark[]
  strips: Strip[]
  contour: boolean
  active?: LayerMark
  shared?: LayerMark
  scene: Scene
  scenes: Scene[]
  gallery: Concept[]
}
export type Events = {
  contour: []
  extract: [image: string, type: 'wand' | 'mask']
  create: [type: LayerType]
  select: [m: Level]
  order: [m: Level, delta: number]
  patch: [m: LayerMark, change: Partial<Layer>]
  action: [m: LayerMark, action: 'travel' | 'delete' | 'upload' | 'wand']
  adjust: [value: ImageLook]
  close: []
}
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
