import { computed, nextTick, ref, watch } from 'vue'
import { tr } from '@/app/i18n'
import { type LayerMark } from '@/project/layers/effects'
import { panelRows, type Level } from '@/project/layers/layerOrder'
import { images, sceneImage } from '@/project/storage/images'
import { number } from '@/project/model'
import { type QMenu } from 'quasar'
import type { Bindings } from './bindings'
/**
 * Derive layer rows and manage inline renaming.
 * @param dependencies - Scene layers, selection and panel event callbacks.
 * @returns Ordered layers, source metadata and editing controls.
 */
export function useLayerList(dependencies: Bindings) {
  const { props, emit } = dependencies
  const strips = computed(
    () => new Map(props.strips.filter((bar) => bar.mark).map((bar) => [bar.mark!, bar])),
  )
  /**
   * Check ownership of the displayed layer.
   * @param m - Drawing mark.
   * @returns Whether another scene owns the layer.
   */
  const inherited = (m: LayerMark) => !props.layers.includes(m)
  const rows = computed(() => panelRows(props.scene, props.layers, props.strips))
  const inset = computed(() => rows.value.some((m) => m?.layer.behind && !m.layer.hidden))
  /**
   * Format the covered scene range.
   * @param m - Drawing mark.
   * @returns A row range or an empty string.
   */
  function span(m: LayerMark) {
    const bar = strips.value.get(m)
    return bar && bar.last > bar.owner ? number(bar.owner) + '–' + number(bar.last) : ''
  }
  const linked = computed(() =>
    props.shared && strips.value.has(props.shared) && !props.active ? props.shared : undefined,
  )
  const current = computed(() => props.active ?? linked.value)
  const selectedIndex = computed(() => (current.value ? rows.value.indexOf(current.value) : -1))
  const sources = computed(() => {
    const names = new Map<string, string>()
    const m = current.value
    const image =
      m && (m.type === 'mask' && !m.layer.flip ? props.scene.image : m.layer.image || source(m)?.image)
    if (m && image) names.set(image, tr('selectedLayer') + ' · ' + label(m))
    if (props.scene.image && !names.has(props.scene.image))
      names.set(props.scene.image, tr('backgroundLayer') + ' · ' + props.scene.title)
    for (const item of [...props.gallery].reverse())
      if (!names.has(item.image)) names.set(item.image, item.title || tr('untitled'))
    return [...names].map(([image, title]) => ({ image, title }))
  })
  const list = ref<HTMLElement>()
  const rename = ref<LayerMark>()
  const target = ref(-1)
  const moving = ref<Level>()
  const dragIndex = computed(() => (moving.value === undefined ? -1 : rows.value.indexOf(moving.value)))
  const properties = ref<QMenu>()
  const ids = new WeakMap<LayerMark, number>()
  let counter = 0
  /**
   * Allocate a stable local key for a layer.
   * @param m - Drawing mark.
   * @returns The row identity.
   */
  function id(m: LayerMark) {
    if (!ids.has(m)) ids.set(m, ++counter)
    return ids.get(m)!
  }
  /**
   * Resolve a layer reference.
   * @param m - Drawing mark.
   * @returns The source scene if present.
   */
  function source(m: LayerMark) {
    return props.scenes.find((s) => s.id === m.layer.source)
  }
  /**
   * Choose a readable layer name.
   * @param m - Drawing mark.
   * @returns The custom name, source title or type.
   */
  function label(m: LayerMark) {
    return (
      m.layer.name ||
      props.gallery.find((g) => g.image === m.layer.image)?.title ||
      source(m)?.title ||
      tr(m.type)
    )
  }
  /**
   * Look up footage linked to the layer.
   * @param m - Drawing mark.
   * @returns Video metadata if present.
   */
  function video(m: LayerMark) {
    const image = m.layer.image || source(m)?.image
    return props.gallery.find((g) => g.image === image)?.video
  }
  /**
   * Choose a preview for the layer source.
   * @param m - Drawing mark.
   * @returns The cached image URL.
   */
  function thumbnail(m: LayerMark) {
    if (m.type === 'mask' && !m.layer.flip) return sceneImage(props.scene)
    const s = source(m)
    return s ? sceneImage(s) : images[m.layer.image || '']
  }
  watch(
    current,
    async () => {
      await nextTick()
      if (moving.value === undefined)
        list.value?.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
    },
    { immediate: true },
  )
  /**
   * Focus the layer name editor.
   * @param m - Drawing mark.
   * @returns Nothing.
   */
  function edit(m: LayerMark) {
    if (m.layer.locked) return
    rename.value = m
    nextTick(() => list.value?.querySelector('input')?.select())
  }
  /**
   * Commit the edited layer name.
   * @param m - Drawing mark.
   * @param input - Rename field.
   * @returns Nothing.
   */
  function finish(m: LayerMark, input: HTMLInputElement) {
    if (rename.value !== m) return
    rename.value = undefined
    const name = input.value.trim() || undefined
    if (name !== label(m) && name !== m.layer.name) emit('patch', m, { name })
  }
  return {
    rows,
    moving,
    list,
    target,
    dragIndex,
    properties,
    sources,
    id,
    linked,
    inherited,
    inset,
    thumbnail,
    rename,
    label,
    finish,
    edit,
    video,
    span,
    current,
    selectedIndex,
  }
}
