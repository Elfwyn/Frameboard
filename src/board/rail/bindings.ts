import { type Scene } from '@/project/model'
export type Props = { scenes: Scene[] }
export type Events = { jump: [index: number] }
export type Bindings = {
  emit: import('@/ui/events').Emit<Events>
  props: Readonly<Props>
}
