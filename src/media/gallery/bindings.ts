import { type Concept, type Scene } from '@/project/model'
export type Props = { items: Concept[]; scenes: Scene[]; busy: boolean }
export type Events = {
  import: [files: File[]]
  video: [opened: boolean]
  grab: [items: Concept[]]
  remove: [item: Concept]
  rename: [item: Concept, title: string]
  place: [item: Concept, scene?: Scene]
}
export type Bindings = {
  props: Readonly<Props>
  emit: import('@/ui/events').Emit<Events>
}
