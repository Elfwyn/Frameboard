import type Gallery from '@/media/gallery/Gallery.vue'
import type Share from '@/sharing/host/Share.vue'
import type Editor from '@/editor/Editor.vue'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { useStripDrag } from './scenes/stripDrag'
import { compose, resizeStrip, type Strip } from '@/project/timeline/spans'
import { tr } from '@/app/i18n'
import { computed, ref, shallowRef, watch } from 'vue'
import { useQuasar, type QMenu } from 'quasar'
import { type Scene } from '@/project/model'
import { provideTransport } from '@/playback/transport'
import { useWorkspace } from '@/project/storage/workspace'
import { helpTopic } from '@/handbook/help'
/**
 * Initialize workspace selection, transport and modal state.
 * @returns Reactive board data and shared controls.
 */
export function useBoardState() {
  const liveEditor = shallowRef<InstanceType<typeof Editor>>()
  const share = ref<InstanceType<typeof Share>>()
  const menus = new Map<string, QMenu>()
  const $q = useQuasar()
  const editor = ref<Scene>(),
    play = ref<number>(),
    focused = ref(false),
    exporting = ref(false),
    importing = ref(false)
  const adjusting = ref<number>()
  const asset = shallowRef<{ strip: Strip; row: number }>()
  const stripsEnabled = ref(localStorage.getItem('frameboard-image-tracks') !== 'off')
  const contextSlot = ref<number>()
  /**
   * Commit a changed image span and reveal its track.
   * @param bar - Image strip.
   * @param start - First row index.
   * @param end - Last row index.
   * @returns Nothing.
   */
  function resizeBar(bar: Strip, start: number, end: number) {
    if (start === bar.owner && end === bar.last) return
    transport.pause()
    checkpoint()
    resizeStrip(scenes.value, bar, start, end)
    if (!stripsEnabled.value) toggleStrips()
  }
  const stripDrag = useStripDrag(resizeBar)
  const selection = stripDrag.range
  /**
   * Toggle and persist image track visibility.
   * @returns Nothing.
   */
  function toggleStrips() {
    stripsEnabled.value = !stripsEnabled.value
    localStorage.setItem('frameboard-image-tracks', stripsEnabled.value ? 'on' : 'off')
  }
  const musicBusy = ref(false)
  const rhythmOpen = ref(false)
  const galleryOpen = ref(false)
  const gallery = ref<InstanceType<typeof Gallery>>()
  const concept = computed(() => gallery.value?.chosen)
  const videoOpen = ref(false)
  const busy = computed(
    () =>
      !!selection.value ||
      !!helpTopic.value ||
      adjusting.value !== undefined ||
      !!asset.value ||
      rhythmOpen.value ||
      videoOpen.value ||
      musicBusy.value ||
      !!editor.value ||
      play.value !== undefined ||
      focused.value ||
      importing.value ||
      exporting.value,
  )
  const {
    board,
    ready,
    checkpoint,
    undo,
    past,
    future,
    historyEnd,
    saving,
    conflict,
    error,
    refresh,
    save,
    keepLocal,
    diskCurrent,
    saved,
  } = useWorkspace(busy)
  const saveState = computed(() => {
    if (editor.value) return { icon: 'edit', label: tr('inProgress') }
    if (error.value || conflict.value)
      return { icon: 'o_error_outline', label: tr('unsaved'), warning: true }
    if (!ready.value || saving.value)
      return { icon: 'sync', label: tr(ready.value ? 'saving' : 'loading') }
    return { icon: 'done', label: tr('saved') }
  })
  const scenes = computed(() => board.value.scenes)
  const chosenId = ref('')
  const chosenIndex = computed(() =>
    Math.max(
      0,
      scenes.value.findIndex((s) => s.id === chosenId.value),
    ),
  )
  const chosen = computed(() => scenes.value[chosenIndex.value])
  const previewScenes = shallowRef<Scene[]>()
  const hasRail = computed(() => ready.value && scenes.value.length > 0 && !galleryOpen.value)
  const composition = computed(() => compose(scenes.value))
  const transport = provideTransport(
    board,
    computed(() => play.value !== undefined),
  )
  const { timing, loading: trackLoading, length: trackLength, playing, index: activeShot } = transport
  watch([trackLoading, playing], () => {
    musicBusy.value = trackLoading.value || playing.value
  })
  watch(
    () => board.value.track?.file,
    () => {
      rhythmOpen.value = false
    },
  )
  // An explicit launch request applies to the first board only.
  watch(
    ready,
    async () => {
      const track = board.value.track?.file
      if (!track) return
      const requested = isTauri()
        ? await invoke<boolean>('start_in_rhythm')
        : location.hash === '#rhythm'
      if (
        requested &&
        board.value.track?.file === track &&
        (trackLoading.value || trackLength.value >= 0.03)
      )
        rhythmOpen.value = true
    },
    { once: true },
  )
  watch(trackLoading, (loading) => {
    if (!loading && trackLength.value < 0.03) rhythmOpen.value = false
  })
  return {
    transport,
    chosenId,
    editor,
    contextSlot,
    menus,
    adjusting,
    checkpoint,
    board,
    previewScenes,
    play,
    timing,
    $q,
    scenes,
    stripsEnabled,
    composition,
    toggleStrips,
    galleryOpen,
    asset,
    importing,
    rhythmOpen,
    exporting,
    share,
    undo,
    videoOpen,
    focused,
    busy,
    historyEnd,
    diskCurrent,
    saved,
    chosen,
    liveEditor,
    ready,
    selection,
    musicBusy,
    playing,
    hasRail,
    conflict,
    error,
    refresh,
    keepLocal,
    saving,
    save,
    trackLength,
    trackLoading,
    past,
    future,
    saveState,
    concept,
    chosenIndex,
    gallery,
    resizeBar,
    activeShot,
    stripDrag,
  }
}
