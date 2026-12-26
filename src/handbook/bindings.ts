export type Events = { open: [] }
export type Bindings = {
  emit: import('@/ui/events').Emit<Events>
}
