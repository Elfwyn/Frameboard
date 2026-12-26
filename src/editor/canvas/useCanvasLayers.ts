import { ref, computed } from 'vue'
import { clone, type Scene } from '@/project/model'
import { compose } from '@/project/timeline/spans'
import type { LayerMark } from '@/project/layers/effects'
import type { Bindings } from '../bindings'
/**
 * Project linked artwork onto the private drawing draft.
 * @param input - Editor props and draft model ({ props, draft }).
 * @returns Owner copies, composed frames and pick indices.
 */
export function useCanvasLayers({ props, draft }: Bindings) {
  const index = props.scenes.findIndex((s) => s.id === props.scene.id)
  // Edit shared layers on private copies of their original rows. The projected
  // marks in frames have scene-relative timing and must never be written back.
  const owners = [...new Set(props.strips.filter((bar) => bar.owner < index).map((bar) => bar.owner))]
  const linked = ref<Record<number, Scene>>(
    props.initialLinked ?? Object.fromEntries(owners.map((i) => [i, clone(props.scenes[i])])),
  )
  const editScenes = computed(() =>
    props.scenes.map((s, i) => (i === index ? draft.value : (linked.value[i] ?? s))),
  )
  const composition = computed(() => compose(editScenes.value))
  // Appending the inherited cutouts leaves local mark indices unchanged.
  // Only the owner's draft receives geometry edits, never a projected copy.
  const canvasMarks = computed(() => [
    ...draft.value.marks,
    ...composition.value.strips[index].flatMap(({ owner, mark }) =>
      owner !== index && mark?.type === 'mask' && mark.layer.flip ? [mark] : [],
    ),
  ])
  const sharedSelection = ref<LayerMark>()
  const pick = computed(() => {
    const indices = new Map(canvasMarks.value.map((m, i) => [m, i]))
    const picks = new Map<LayerMark, number>()
    for (const { mark, projected } of composition.value.strips[index]) {
      if (!mark || !projected) continue
      const id = indices.get(mark)
      if (id !== undefined) picks.set(projected, id)
    }
    return picks
  })
  return { index, owners, linked, editScenes, composition, canvasMarks, sharedSelection, pick }
}
