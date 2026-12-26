import { type History, type Action } from '@/sharing/sharedDraft'
import { type Scene, type Concept } from '@/project/model'
import { type Strip } from '@/project/timeline/spans'
export type Props = {
  scene: Scene
  scenes: Scene[]
  gallery: Concept[]
  previewing: boolean
  strips: Strip[]
  remote?: History
  uploadImage?: (url: string, title: string) => Promise<string>
  initialLinked?: Record<number, Scene>
}
export type Events = {
  changed: []
  action: [action: Action]
  preview: [rows: Scene[]]
  save: [s: Scene, linked: Scene[]]
  close: []
}
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
  draft: import('vue').Ref<Scene>
}
