/** Preserve the overloaded event signatures inferred by defineEmits in composables. */
type Overloads<U> = (U extends unknown ? (value: U) => void : never) extends (value: infer I) => void
  ? I
  : never
export type Emit<Events extends Record<string, unknown[]>> = Overloads<
  { [K in keyof Events]: (event: K, ...args: Events[K]) => void }[keyof Events]
>
